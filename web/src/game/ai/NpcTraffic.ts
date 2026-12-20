import {green,route as shuttle} from "../post";
import * as THREE from "three";
import type { RoadGraph, RoadNodeId } from "../world/RoadGraph";
import { nodeWorldPosition } from "../world/RoadGraph";
import { aStar } from "../routing/aStar";
import type { VehicleState } from "../state";
import { createDefaultVehicleState } from "../state";


type NpcCar = {
  id: number;
  vehicle: VehicleState;
  wait: number;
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

export class NpcTraffic {
  private readonly graph: RoadGraph;
  private readonly maxCars: number;
  private cars: NpcCar[] = [];
  private readonly nearby: RoadNodeId[];

  constructor(graph: RoadGraph, maxCars = 10, spawn?: {x:number;z:number}) {
    this.graph = graph;
    this.maxCars = Math.max(0, Math.min(48, maxCars));
    this.nearby=spawn?[...graph.nodes.values()].filter(n=>{
      const d=Math.hypot(n.x-spawn.x,n.z-spawn.z);
      return d>33&&d<320;
    }).map(n=>n.id):[];
    this.seedInitialCars();
  }

  getCars() {
    return this.cars;
  }

  private randomNode(seed: number) {
    const nodes = Array.from(this.graph.nodes.keys());
    const idx = Math.floor(seededRng(seed) * nodes.length);
    return nodes[Math.max(0, Math.min(nodes.length - 1, idx))];
  }

  private seedInitialCars() {
    const count = this.maxCars;
    const nextCars: NpcCar[] = [];
    for (let i = 0; i < count; i++) {
      const start = this.nearby.length ? this.nearby[Math.floor(i*this.nearby.length/count)] : this.randomNode(1000 + i * 17);
      const goal = this.nearby.length>1 ? this.nearby[(Math.floor(i*this.nearby.length/count)+Math.ceil(this.nearby.length/2))%this.nearby.length] : this.randomNode(2000 + i * 31);
      const route = aStar(this.graph, start, goal);
      const startPos = nodeWorldPosition(this.graph, start);
      const next=nodeWorldPosition(this.graph,route[1]??start);
      const yaw = Math.atan2(startPos.x-next.x,startPos.z-next.z);

      if(route.length<2 || nextCars.some(other=>other.vehicle.position.distanceTo(startPos)<14))continue;
      nextCars.push({
        id: i,
        vehicle: createDefaultVehicleState(startPos, yaw),
        wait:0,
        route,
        routeIdx: 0,
        targetSpeed: 10 + seededRng(i * 97) * 6,
        color: new THREE.Color().setHSL(seededRng(i * 53), 0.75, 0.55),
      });
    }
    this.cars = nextCars;
  }

  private reroute(car: NpcCar, seed: number) {
    const current = this.closestNodeId(car.vehicle.position.x, car.vehicle.position.z);
    const goal = this.randomNode(seed);
    car.route = aStar(this.graph, current, goal);
    car.routeIdx = 0;
    car.targetSpeed = 10 + seededRng(seed + car.id * 13) * 6;
  }

  private closestNodeId(x: number, z: number): RoadNodeId {
    // small graph → linear scan is fine
    let best: RoadNodeId = Array.from(this.graph.nodes.keys())[0] ?? "n0";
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
   * Fixed-step update. Does simple waypoint-following and very light separation.
   */
  step(dt: number, player: VehicleState | null,time=0, blocked?: (x:number,z:number)=>boolean) {
    const cars = this.cars;
    const bus=shuttle(time);
    if (!cars.length) return;

    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];

      // Ensure route exists
      if (car.route.length === 0) {
        this.reroute(car, 4000 + car.id * 101 + Math.floor(car.vehicle.position.x));
      }

      const waypointId = car.route[Math.min(car.route.length - 1, car.routeIdx)];
      const wp = this.graph.nodes.get(waypointId);
      if (!wp) {
        this.reroute(car, 5000 + car.id * 97);
        continue;
      }

      // Right-hand lane offset along an actual graph edge. At a junction
      // blend the incoming and outgoing normals to meet in the same quadrant.
      const prev=this.graph.nodes.get(car.route[car.routeIdx-1])??wp;
      const next=this.graph.nodes.get(car.route[car.routeIdx+1])??wp;
      const len=Math.hypot(wp.x-prev.x,wp.z-prev.z)||1;
      const out=Math.hypot(next.x-wp.x,next.z-wp.z)||1;
      // Keep the physical lane centre continuous across short graph fragments.
      const lane=4.9;
      const normalX=(prev.z-wp.z)/len, normalZ=(wp.x-prev.x)/len;
      const bend=(wp.x-prev.x)*(next.x-wp.x)+(wp.z-prev.z)*(next.z-wp.z);
      const tx=wp.x+lane*(normalX+(bend===0?(wp.z-next.z)/out:0));
      const tz=wp.z+lane*(normalZ+(bend===0?(next.x-wp.x)/out:0));
      const dx=tx-car.vehicle.position.x,dz=tz-car.vehicle.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      const vertical=Math.abs(dz)>Math.abs(dx);
      const signal=wp.x===0&&wp.z<=-315&&wp.z>=-840&&dist>10&&dist<29&&vertical!==green(wp.x,wp.z,time);
      if(signal){car.vehicle.speed=0;car.vehicle.velocity.setScalar(0);continue}
      // Finish each connected edge before selecting the next one.
      if (dist < .25) {
        if (++car.routeIdx >= car.route.length) this.reroute(car,6000+car.id*61+Math.floor(time));
        continue;
      }
      const desiredYaw = Math.atan2(-dx, -dz);
      // Basic separation: if close to another car or player, brake.
      const ahead=(x:number,z:number)=>-x*Math.sin(car.vehicle.yaw)-z*Math.cos(car.vehicle.yaw)>0;
      let nearBlock=Math.hypot(bus.x-car.vehicle.position.x,bus.z-car.vehicle.position.z)<14;
      for (let j = 0; j < cars.length; j++) {
        if (j === i) continue;
        const o = cars[j].vehicle.position;
        const ddx = o.x - car.vehicle.position.x;
        const ddz = o.z - car.vehicle.position.z;
        const across=Math.abs(ddx*Math.cos(car.vehicle.yaw)-ddz*Math.sin(car.vehicle.yaw));
        const crossing=Math.abs(Math.sin(cars[j].vehicle.yaw-car.vehicle.yaw))>.5;
        if (ddx * ddx + ddz * ddz < 14 * 14 && ahead(ddx,ddz) &&
            (across<4 || (crossing && cars[j].id<car.id))) {
          nearBlock = true;
          break;
        }
      }
      if (!nearBlock && player) {
        const ddx = player.position.x - car.vehicle.position.x;
        const ddz = player.position.z - car.vehicle.position.z;
        if (ddx * ddx + ddz * ddz < 17 * 17 && ahead(ddx,ddz) && Math.abs(ddx*Math.cos(car.vehicle.yaw)-ddz*Math.sin(car.vehicle.yaw))<5) nearBlock = true;
      }

      const v = car.vehicle;
      car.wait=nearBlock?car.wait+dt:0;
      if(car.wait>8+car.id%4 && car.routeIdx>0){
        car.route=[car.route[car.routeIdx-1]];
        car.routeIdx=0;
        car.wait=0;
        continue;
      }
      // Yield on approach when our paths intersect within braking distance.
      // Once inside the junction, clear it instead of stopping across a lane.
      if(player&&!nearBlock&&dist>11&&dist<36&&Math.abs(player.speed)>4){
        const t=dist/Math.max(5,v.speed);
        const px=player.position.x+player.velocity.x*t;
        const pz=player.position.z+player.velocity.z*t;
        if(t<2.8&&Math.hypot(px-wp.x,pz-wp.z)<18)nearBlock=true;
      }
      const speed = clamp(v.speed + (nearBlock ? -16 : 4)*dt,0,car.targetSpeed);
      const move = Math.min(dist, speed*dt);
      const x = v.position.x + dx/dist*move, z = v.position.z + dz/dist*move;
      if (blocked?.(x,z)) {
        v.speed=0;
        v.velocity.setScalar(0);
        // Backtrack on the same edge, never snap through a block.
        if(car.routeIdx>0) {
          car.route=[car.route[car.routeIdx-1]];
          car.routeIdx=0;
        }
        continue;
      }
      v.speed=speed;
      v.yaw+=clamp(angleDelta(desiredYaw,v.yaw),-dt*4,dt*4);
      v.velocity.set(dx/dist*speed,0,dz/dist*speed);
      v.position.x=x;
      v.position.z=z;
    }
  }
}

