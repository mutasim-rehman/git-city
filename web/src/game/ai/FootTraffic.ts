import { ground, type Point, type Space } from "../airspace";
import { stops, route as shuttle } from "../post";
import { civicSignals, crossingOffset, crossingTime, curbX, walkSignal } from "../../lib/city/civic";
import { courtyardHomes, developedLot } from "@/lib/city/housing";
import { destinationAprons, WORLD_DESTINATIONS, type WorldDestination } from "@/lib/city/landUse";
import { isBusinessOpenFactor, type CityActivityState } from "@/lib/city/schedule";
import type { RoadSegment } from "@/lib/city/layout";

type Activity = "walk" | "chat" | "work" | "sit" | "wait";
type Origin = Point & { y: number; yaw: number };
type Area = WorldDestination["archetype"] | "stop" | "street" | "home" | "factory" | "shopping";

export interface Pedestrian extends Point {
  id: number;
  area: Area;
  site?: WorldDestination;
  activity: Activity;
  crossing?: { junction: number; started?: number };
  a: Point;
  b: Point;
  base: number;
  yaw: number;
  forward: boolean;
  patience: number;
  probability: number;
  scale: number;
  width: number;
  speed: number;
  gait: number;
  moving: number;
  alert:number;
  stumble:number;
  wait: number;
  priority: number;
  umbrella: number;
  lag: number;
  distance: number;
}

function random(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function local(o: Origin, x: number, z: number): Point {
  const c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  return { x: o.x + x * c + z * s, z: o.z - x * s + z * c };
}

function activityFactor(p: Pedestrian, s: CityActivityState) {
  const open = p.site ? isBusinessOpenFactor(s.hour, p.site.openHour, p.site.closeHour) : 1;
  const seating = p.activity === "sit" ? s.outdoorSeatingFactor : 1;
  switch (p.area) {
    case "hospital": return (.55 + .28 * s.commercial + .15 * s.commute) * seating;
    case "construction": return s.construction * open;
    case "factory": return .1 + .74 * s.construction + .18 * s.commute;
    case "workshop": return open * (.42 + .56 * s.construction);
    case "stop": return .2 + .6 * s.commute + .35 * s.pedestrianDensity;
    case "railway": return open * (.45 + .54 * s.commute);
    case "shopping": return .12 + .63 * s.commercial + .22 * s.nightlife;
    case "cinema": return open * (.42 + .6 * s.nightlife);
    case "diner":
    case "night_market": return open * (.42 + .48 * s.dining + .28 * s.nightlife) * seating;
    case "park_pavilion": return s.parkLife * seating;
    case "home": return (.14 + .36 * s.commute + .32 * s.parkLife) * s.outdoorSeatingFactor;
    case "school": return open * (.54 + .46 * s.commute) * s.outdoorSeatingFactor;
    case "farmstead": return open * (.15 + .75 * s.construction);
    default: return s.pedestrianDensity * open * seating;
  }
}

// Local walkable strips between doorways, stalls and street furniture. All
// anchors use the same origin, orientation and finished floor as the building.
function populate(dest: WorldDestination, crowd: FootTraffic) {
  const origin = { ...dest, y: dest.y + destinationAprons[dest.archetype].h };
  function line(x: number, z: number, X: number, Z: number, n: number) {
    crowd.walk(origin, dest.archetype, x, z, X, Z, n, dest);
  }
  function stand(x: number, z: number, yaw: number, activity: Activity) {
    crowd.stationary(origin, dest.archetype, x, z, yaw, activity, dest);
  }
  function pair(x: number, z: number, seated = false) {
    for (const side of [-1, 1])
      stand(x + side * (seated ? .9 : .68), z, -side * Math.PI / 2, seated ? "sit" : "chat");
  }
  switch (dest.archetype) {
    case "cinema":
      for (let i = 0; i < 5; i++) stand(-.2 + i * .16, 21.3 + i * 1.04, Math.PI, "wait");
      for (const side of [-1, 1]) {
        pair(side * 6, 22);
        line(side * 3, 26, side * 29, 26, 4);
      }
      break;
    case "hospital":
      line(11.7, -25, 11.7, 26, 6);
      line(25, -32, 25, 32, 5);
      pair(18, -16, true);
      pair(31, 22, true);
      pair(13.2, 12);
      break;
    case "markaz":
      for (const z of [-16, -6, 6, 16]) pair(-3.5, z, true);
      line(-.9, -26, -.9, 26, 6);
      for (const s of [-1, 1]) line(-4, s * 26, 18, s * 26, 4);
      break;
    case "bazaar":
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        stand(sx * 35, sz * 29.3, sz > 0 ? Math.PI : 0, "work");
        line(sx * 27, sz * 26, sx * 42, sz * 26, 3);
        line(sx * 23, sz * 26, sx * 23, sz * 47, 2);
      }
      break;
    case "night_market":
      for (const s of [-1, 1]) {
        for (const z of [-16, 0, 16]) pair(s * 4.5, z, true);
        line(s * 11, -19, s * 11, 19, 5);
        pair(s * 13, -3);
      }
      break;
    case "construction":
      line(-32, 23, 29, 23, 5);
      line(17, -16, 17, 18, 3);
      for (const x of [-20, -8, 6]) stand(x, 14.2, Math.PI, "work");
      break;
    case "workshop":
      line(-18, 8, 16, 8, 5);
      for (const x of [-13, 0, 13]) stand(x, 3.2, Math.PI, "work");
      break;
    case "civic_precinct":
      line(-29, 9, 29, 9, 7);
      pair(-16, 14);
      pair(1, 6);
      break;
    case "petrol":
      line(-14, 11, 8, 11, 4);
      pair(12, 10, true);
      stand(4, 1, -Math.PI / 2, "work");
      break;
    case "village":
      pair(-9, 22, true);
      pair(-3, 22, true);
      line(-13, 5, 13, 5, 5);
      line(-14, 26, 14, 26, 4);
      pair(5, 14);
      break;
    case "railway":
      origin.y = dest.y + 1.3;
      line(-26, -.4, 25, -.4, 6);
      for (const x of [-19, -7, 1, 2.5, 12]) stand(x, -2.5, Math.PI, "wait");
      break;
    case "diner":
      for (const x of [-8, -1, 6]) pair(x, 8, true);
      line(-12, 11, 14, 11, 4);
      break;
    case "farmstead":
      line(-13, 8, 16, 8, 3);
      stand(4, 5.8, Math.PI, "work");
      break;
    case "park_pavilion":
      pair(-9, -10, true);
      pair(-9, 10, true);
      line(-1.6, -13, -1.6, 13, 4);
      pair(-5.2, 1);
      break;
    case "school":
      line(-14, -2, 14, -2, 5);
      line(10, 2, 10, 14, 3);
      pair(-11, 9);
      pair(2, 12);
      break;
  }
}

// Split at actual intersections, including diagonal streets. A pavement run
// ends before the cross street. Walkers never take a shortcut across a junction.
function sidewalks(roads: RoadSegment[], crowd: FootTraffic) {
  for (const r of roads) {
    if (!["residential", "commercial", "service", "collector", "avenue"].includes(r.roadClass ?? "")) continue;
    const dx = r.x2 - r.x1, dz = r.z2 - r.z1;
    const length = Math.hypot(dx, dz);
    if (length < 50) continue;
    const origin = { x: r.x1, z: r.z1, y: .1, yaw: Math.atan2(dx, dz) };
    const cuts = [0, length];
    for (const b of roads) {
      const bx = b.x2 - b.x1, bz = b.z2 - b.z1;
      const det = dx * bz - dz * bx;
      if (Math.abs(det) < .001) continue;
      const tx = b.x1 - r.x1, tz = b.z1 - r.z1;
      const t = (tx * bz - tz * bx) / det, u = (tx * dz - tz * dx) / det;
      if (u >= 0 && u <= 1 && t > 0 && t < 1) cuts.push(length * t);
    }
    cuts.sort((a, b) => a - b);
    const area = r.roadClass === "service" ? "factory" :
      r.roadClass === "commercial" || r.roadClass === "avenue" ? "shopping" : "street";
    const n = r.roadClass === "avenue" ? 5 : area === "shopping" ? 3 : 1;
    for (let i = 1; i < cuts.length; i++) {
      const runs = Math.ceil((cuts[i] - cuts[i - 1]) / 100);
      const run = (cuts[i] - cuts[i - 1]) / runs;
      if (run < 46) continue;
      for (let j = 0; j < runs; j++) for (const side of [-1, 1]) {
        const start = cuts[i - 1] + j * run, lane = side * (r.width / 2 + 2.2);
        const mid = local(origin, lane, start + run / 2);
        if (developedLot(mid.x, mid.z, 1)) continue;
        crowd.walk(origin, area, lane, start + 15, lane, start + run - 15, n);
      }
    }
  }
}

// A shuttle runs to a timetable even when the avenue is red. Check the
// whole crossing interval against its future footprint before stepping out.
function crossingClear(p: Pedestrian, space: Space, focus: Point, now: number) {
  const onStripes = (v: Point) => Math.abs(v.z-p.z) < 5.1 && Math.abs(v.x) < curbX+2;
  if (onStripes(focus) || space.traffic.some(onStripes)) return false;
  for (let i=0; i<=32; i++) {
    const x=p.b.x*(1-i/16);
    const bus=shuttle(now+crossingTime*i/32);
    if (Math.abs(bus.x-x)<2.8 && Math.abs(bus.z-p.z)<12) return false;
  }
  return space.block(-p.b.x,p.b.z,.38) <= .44;
}

const cell = (v: number) => Math.floor(v / 128);
const key = (x: number, z: number) => x * 1024 + z;

export class FootTraffic {
  private bins = new Map<number, Pedestrian[]>();
  private count = 0;
  private candidates: Pedestrian[] = [];
  visible: Pedestrian[] = [];
  time = 0;

  constructor(roads: RoadSegment[]) {
    for (const d of WORLD_DESTINATIONS) populate(d, this);
    for (const stop of stops) {
      const origin = { ...stop, y: .12, yaw: 0 };
      for (let i = 0; i < 4; i++) this.stationary(origin, "stop", .65, -5 - 1.2 * i, -1.4, "wait");
      this.walk(origin, "stop", 1.7, 5.8, 1.7, 20, 3);
      this.walk(origin, "stop", -23.8, -16, -23.8, 21, 4);
    }
    for (const home of courtyardHomes()) {
      const z = home.depth / 2 + 9.5;
      this.walk(home, "home", -8, z, 8, z, 2);
    }
    sidewalks(roads, this);
    // Keep the normal walk strips on the pavement. Only these short
    // curb approaches can branch onto marked paint, one per crossing.
    for (const junction of civicSignals) for (const side of [-1,1]) {
      const z = junction + side*crossingOffset;
      if (!roads.some(r=>r.x1===0 && r.x2===0 && r.width>=20 &&
          z>=Math.min(r.z1,r.z2) && z<=Math.max(r.z1,r.z2))) continue;
      const x = side*curbX;
      const origin = {x,z,y:.15,yaw:0};
      const p = this.add(origin,"shopping","walk",{x,z:z+side*9},{x,z},
        side===1 ? Math.PI : 0,random(junction+side));
      p.crossing = {junction};
      p.probability *= .72;
    }
  }

  private add(origin: Origin, area: Area, activity: Activity, a: Point, b: Point,
    yaw: number, fraction: number, site?: WorldDestination) {
    const id = this.count++, x = a.x + fraction * (b.x - a.x), z = a.z + fraction * (b.z - a.z);
    const index = key(cell(x), cell(z));
    let group = this.bins.get(index);
    if (!group) this.bins.set(index, group = []);
    const forward = id % 2 === 0;
    const p: Pedestrian = {
      id, area, site, activity, a, b, x, z, base: origin.y, forward,
      yaw: yaw + (activity === "walk" && !forward ? Math.PI : 0),
      speed: 1.02 + .64 * random(13 * id + 4),
      patience: .75 + 2.2 * random(id * 23),
      probability: random(43 * id + 2), umbrella: random(37 * id + 8),
      width: .9 + .2 * random(7 * id),
      scale: (area === "school" && id % 4 ? .75 : .95) + .11 * random(11 * id),
      gait: 6 * random(id * 97), moving: 0, alert:0, stumble:0, wait: 0, priority: 0, lag: 0, distance: 0,
    };
    group.push(p);
    return p;
  }

  walk(o: Origin, area: Area, x: number, z: number, X: number, Z: number, n: number, site?: WorldDestination) {
    const yaw = Math.atan2(X - x, Z - z);
    for (let i = 0; i < n; i++) {
      const offset = n === 1 ? 0 : i % 2 ? .44 : -.44;
      const u = offset * Math.cos(yaw), v = -offset * Math.sin(yaw);
      this.add(o, area, "walk", local(o, x + u, z + v), local(o, X + u, Z + v),
        o.yaw + yaw, (i + .25 + .5 * random(this.count)) / n, site);
    }
  }

  stationary(o: Origin, area: Area, x: number, z: number, yaw: number, activity: Activity, site?: WorldDestination) {
    const p = local(o, x, z);
    this.add(o, area, activity, p, p, o.yaw + yaw, 0, site);
  }

  step(space: Space, focus: Point, s: CityActivityState, dt: number, clock = this.time + dt) {
    this.time += dt;
    const list = this.candidates;
    list.length = 0;
    // The bin key uses the start of each walk and each strip is shorter
    // than 80 m. Expand the query by this bound, then test actual distance.
    for (let x = cell(focus.x - 290); x <= cell(focus.x + 290); x++)
      for (let z = cell(focus.z - 290); z <= cell(focus.z + 290); z++) {
        const bin = this.bins.get(key(x, z));
        if (!bin) continue;
        for (const p of bin) {
          const d = Math.hypot(p.x - focus.x, p.z - focus.z);
          const crossing = p.crossing?.started !== undefined;
          if (d > 205 || (!crossing && p.probability > activityFactor(p, s) * Math.min(1, (205 - d) / 80))) continue;
          p.distance = d;
          p.priority = d - (crossing ? 36 : p.site ? 12 : 0);
          list.push(p);
        }
      }
    list.sort((a, b) => a.priority - b.priority);
    const visible = this.visible;
    visible.length = 0;
    space.pedestrians.length = 0;
    for (const p of list) {
      if (visible.length >= 96) break;
      if (p.area === "home") p.base = ground(p.x, p.z);
      // Chairs sit 21 cm beyond the tabletop collider. A standing person's
      // clearance would reject every seated visitor at every cafe.
      if (space.block(p.x, p.z, p.activity === "sit" ? .17 : .29) > p.base + .32) continue;
      const shock=space.motion.shock,driver=space.driver;
      const alarm=shock.life>0&&Math.hypot(p.x-shock.x,p.z-shock.z)<shock.radius;
      const close=driver.speed>3&&p.distance<Math.min(19,5+driver.speed*.8);
      p.alert=Math.max(0,p.alert-dt*1.4);
      p.stumble=Math.max(0,p.stumble-dt*1.9);
      if(close||alarm){
        p.alert=1;
        if(alarm&&shock.life>1.15&&Math.hypot(p.x-shock.x,p.z-shock.z)<6&&p.activity!=="sit")p.stumble=1;
        if(close && p.activity==="walk"&&!p.crossing){
          const dx=p.b.x-p.a.x,dz=p.b.z-p.a.z;
          p.forward=dx*(p.x-focus.x)+dz*(p.z-focus.z)>0;
          p.wait=0;
        }
      }
      if (p.activity === "walk") {
        p.lag += dt;
        if (dt && (p.distance < 90 || p.lag >= .12)) {
          this.advance(p, space, s, p.lag, focus, clock);
          p.lag = 0;
        }
      }
      visible.push(p);
      space.pedestrians.push(p);
    }
  }

  private advance(p: Pedestrian, space: Space, s: CityActivityState, dt: number, focus: Point, clock: number) {
    const gate = p.crossing;
    if (gate?.started !== undefined) {
      // Absolute signal time keeps a distant, throttled walker in phase.
      const fraction = Math.min(1,Math.max(0,(clock-gate.started)/crossingTime));
      const x = p.b.x*(1-2*fraction);
      const turn = -Math.sign(p.b.x)*Math.PI/2 - p.yaw;
      p.yaw += Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*10);
      p.gait += Math.abs(x-p.x)*3.36;
      p.moving = Math.min(1,p.moving+dt*9);
      p.x = x;
      p.base = .15 + .07*Math.max(0,Math.min(1,Math.abs(x)-9.5));
      if (fraction === 1) {
        p.a.x = p.b.x = x;
        p.forward = false;
        gate.started = undefined;
      }
      return;
    }
    let walking = 0;
    const target = p.forward ? p.b : p.a;
    const dx = target.x - p.x, dz = target.z - p.z;
    const d = Math.hypot(dx, dz);
    p.wait = Math.max(0, p.wait - dt);
    if (!p.wait) {
      const step = Math.min(d, dt * p.speed * (1 + s.rain * .23 + p.alert*.8));
      const x = p.x + dx * step / (d || 1), z = p.z + dz * step / (d || 1);
      if (gate && p.forward && d < .2) {
        p.x = p.b.x;
        p.z = p.b.z;
        p.base = .22;
        const turn = -Math.sign(p.x)*Math.PI/2 - p.yaw;
        p.yaw += Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*10);
        if (walkSignal(gate.junction,clock)) {
          if (crossingClear(p,space,focus,clock)) gate.started = clock;
          else p.wait = .28;
        }
      } else if (!gate && d>.7 && space.block(x,z,.38)>p.base+.32) {
        // A short lateral step stays within the pavement margin. Do not
        // move further from the planned strip on each blocked frame.
        const ux=dz/d,uz=-dx/d;
        const offset=(p.x-p.a.x)*ux+(p.z-p.a.z)*uz;
        let moved=false;
        for(const sign of [1,-1]){
          if(Math.abs(offset+sign*step)>.79)continue;
          const X=p.x+ux*step*sign,Z=p.z+uz*step*sign;
          if(space.clearStep(X,Z,p.base,.3)&&space.block(X,Z,.3)<=p.base+.32){
            p.x=X;p.z=Z;p.gait+=step*4.64;walking=1;moved=true;break;
          }
        }
        if(!moved){p.forward=!p.forward;p.wait=.4}
      } else if (d < .2 || space.block(x, z, .38) > p.base + .32) {
        p.forward = !p.forward;
        p.wait = p.patience;
      } else if (p.distance > 4 && !space.traffic.some(v => (x - v.x) ** 2 + (z - v.z) ** 2 < 5.4 ** 2)) {
        const blocked = this.visible.some(v => (x - v.x) ** 2 + (z - v.z) ** 2 < .72 ** 2);
        if (blocked) {
          p.wait = .46;
          p.forward = !p.forward;
        } else {
          const delta = Math.atan2(dx, dz) - p.yaw;
          p.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 9);
          p.x = x;
          p.z = z;
          if (gate) p.base = .15 + .07*Math.max(0,Math.min(1,2.3-Math.abs(z-p.b.z)));
          p.gait += step * 4.64;
          walking = 1;
        }
      }
    }
    p.moving += (walking - p.moving) * Math.min(1, dt * 14);
  }
}
