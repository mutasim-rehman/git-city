"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { Airframe, Blades } from "@/components/city/Kestrel";
import { TyreTrail } from "@/components/city/TyreTrail";
import type { Game } from "@/game/Game";
import { Wash } from "@/game/content/KestrelAir";
import { gait, outfitFor, people, type Pose } from "@/components/city/People";
import { Fleet, Motor, type WheelsInput } from "@/game/content/Coachwork";
import { Cabin } from "@/game/content/Cabin";
import { NpcTraffic, type NpcCar } from "@/game/ai/NpcTraffic";
import { streetTuning } from "@/game/content/cars";
import { ground, type Ship, type Space } from "@/game/airspace";
import { advance as flyOn, makeCourse, newRun, type Course } from "@/game/skyline";
import { basant } from "@/ink/basant";
import { InkLamp } from "@/ink/Lamp";
import type { RoadGraph } from "@/game/world/RoadGraph";
import type { PositionedBuilding } from "@/lib/types";
import type { LayoutRect } from "@/lib/city/layout";
import type { Actor, Shot } from "./shot";

/** The time inside the shot, shared by everything that acts in it. */
export type Reel = { t: number; hour: number; rain: number };
type Of<K extends Actor["kind"]> = Extract<Actor, { kind: K }>;

/** How the ground tips a car: nose up or down, and sideways. */
function lie(x: number, z: number, yaw: number) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return { slope: Math.atan2(ground(x - 3 * s, z - 3 * c) - ground(x + 3 * s, z + 3 * c), 6), bank: Math.atan2(ground(x + 1.6 * c, z - 1.6 * s) - ground(x - 1.6 * c, z + 1.6 * s), 3.2) };
}

/** The car with the leading part. The film says where it goes, the car knows how to turn its wheels. */
function Star({ a, reel }: { a: Of<"car">; reel: Reel }) {
  const id = a.id ?? "cm1", body = useRef<T.Group>(null), lamps = useRef<T.Group>(null), brake = useRef(false), seat = useRef<0 | 1 | 2>(a.seat ? 1 : 0);
  const motion = useRef<WheelsInput>({ speed: 0, steer: 0, spinning: 0, locked: false }), power = () => (typeof a.lights === "function" ? a.lights(reel.t) : (a.lights ?? 0));
  const inside = useRef({ speed: 0, top: 60, steer: 0, sway: 0, surge: 0, heave: 0, shake: 0 });
  useEffect(() => { inside.current.top = streetTuning(id).maxSpeed; }, [id]);
  // What the tyres need to know to throw up spray or dust. In play the game itself tells them.
  const tyres = useRef({ state: { player: { vehicle: { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 }, yaw: 0 } } }, vehicle: { traction: 0.9, airborne: false, slide: 0, spinning: 0 } });
  useFrame(() => {
    const r = a.ride(reel.t), y = ground(r.x, r.z), { slope, bank } = lie(r.x, r.z, r.yaw);
    Object.assign(motion.current, { speed: r.speed, steer: r.steer });
    Object.assign(inside.current, { speed: r.speed, steer: r.steer, sway: -r.roll * 160, surge: r.pitch * 200 });
    brake.current = a.brake?.(reel.t) ?? false;
    const v = tyres.current.state.player.vehicle;
    v.position.x = r.x; v.position.z = r.z; v.yaw = r.yaw;
    v.velocity.x = -Math.sin(r.yaw) * r.speed; v.velocity.z = -Math.cos(r.yaw) * r.speed;
    tyres.current.vehicle.slide = typeof a.trail === "function" ? a.trail(reel.t) : 0;
    body.current!.position.set(r.x, y + 0.1 + (a.lift ?? 0), r.z);
    body.current!.rotation.set(slope + r.pitch, r.yaw, bank + r.roll, "YXZ");
    lamps.current!.position.set(r.x, y + 1.5 + (a.lift ?? 0), r.z);
    lamps.current!.rotation.set(slope, r.yaw, bank, "YXZ");
  });
  return (
    <>
      <group ref={lamps}>
        <group position={[0, -0.3, -4.7]}><InkLamp slot={0} color="#ffd38c" reach={70} power={3.4} to={[0, -0.05, -1]} spread={0.46} dim={power} /></group>
        <group position={[0, -0.2, 4.9]}><InkLamp slot={1} color="#ff3414" reach={5.2} power={0.4} to={[0, -0.62, 0.78]} spread={1.2} dim={() => power() * (brake.current ? 2.4 : 1)} /></group>
      </group>
      <group ref={body}>
        <Motor id={id} color={a.color} motion={motion} brake={brake} lightsOn={power} seat={a.seat ? seat : undefined} />
        {a.seat && <Cabin id={id} seat={seat} drive={inside} />}
      </group>
      {!!a.trail && <TyreTrail game={tyres.current as unknown as Game} />}
    </>
  );
}

/** Other cars that follow the script. They use the same bodies as the traffic in the game. */
function Extras({ a, reel }: { a: Of<"cars">; reel: Reel }) {
  const cars = useMemo(() => {
    const list = a.list.map(({ role, id }) => ({ id, role, vehicle: { position: new T.Vector3(), yaw: 0, speed: 0 }, from: { x: 0, z: 0, yaw: 0 }, pitch: 0, roll: 0, steer: 0 }) as unknown as NpcCar);
    return { list, traffic: { blend: 1, getCars: () => list } as unknown as NpcTraffic };
  }, [a]);
  useFrame(() => {
    a.list.forEach(({ ride }, i) => {
      const c = cars.list[i]!, r = ride(reel.t), y = ground(r.x, r.z), { slope, bank } = lie(r.x, r.z, r.yaw);
      c.vehicle.position.set(r.x, y + 1.5, r.z);
      c.vehicle.yaw = r.yaw; c.vehicle.speed = r.speed;
      Object.assign(c.from, { x: r.x, z: r.z, yaw: r.yaw });
      c.pitch = slope + r.pitch; c.roll = bank + r.roll; c.steer = r.steer;
    });
  }, -1);
  return <Fleet traffic={cars.traffic} radius={1400} />;
}

/** The game's own drivers, let loose round one spot. */
function Drivers({ a, reel, graph, space }: { a: Of<"traffic">; reel: Reel; graph: RoadGraph; space: Space }) {
  const traffic = useMemo(() => new NpcTraffic(graph, a.most, { x: a.near[0], z: a.near[1] }), [graph, a]), rest = useRef(0), time = useRef(a.seed ?? 40);
  useFrame((_, dt) => {
    rest.current += Math.min(dt, 0.1);
    const step = 1 / 60;
    while (rest.current >= step) { rest.current -= step; time.current += step; traffic.step(step, null, time.current, undefined, reel.hour, reel.rain, space.physical); }
    traffic.blend = rest.current / step;
  }, -1);
  return <Fleet traffic={traffic} radius={900} />;
}

function Crowd({ a, reel }: { a: Of<"people">; reel: Reel }) {
  const dressed = useRef(new Map<string, ReturnType<typeof outfitFor>>());
  useFrame(() => {
    for (const p of a.list(reel.t)) {
      const key = p.seed + (p.look ?? "");
      let o = dressed.current.get(key);
      if (!o) dressed.current.set(key, (o = outfitFor(p.seed, p.look as Parameters<typeof outfitFor>[1])));
      const size = p.size ?? 1, g = gait(p.speed ?? 0, size), walking = (p.speed ?? 0) > 0.15;
      people.put(p.x, p.y ?? ground(p.x, p.z), p.z, p.yaw, size, o, { phase: (p.phase ?? p.seed) + reel.t * (walking ? g.turn : 1.2), stride: walking ? g.stride : 0, pose: (p.pose ?? 0) as Pose, umbrella: p.umbrella });
    }
  });
  return null;
}

function Kestrel({ a, reel }: { a: Of<"helicopter">; reel: Reel }) {
  const body = useRef<T.Group>(null), rotor = useRef<T.Group>(null);
  const s = useMemo(() => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, speed: 0, vx: 0, vy: 0, vz: 0, rpm: 1, agl: 90, landed: false, assist: false, status: "" }) as unknown as Ship, []);
  useFrame((_, dt) => {
    const f = a.fly(reel.t), e = 1 / 30, q = a.fly(reel.t + e);
    Object.assign(s, { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch ?? 0, roll: f.roll ?? 0, vx: f.vx ?? (q.x - f.x) / e, vy: f.vy ?? (q.y - f.y) / e, vz: f.vz ?? (q.z - f.z) / e, agl: f.y - ground(f.x, f.z) });
    s.speed = Math.hypot(s.vx, s.vz);
    body.current!.position.set(f.x, f.y, f.z);
    body.current!.rotation.set(s.pitch, s.yaw, s.roll, "YXZ");
    rotor.current!.rotation.y += Math.min(dt, 0.1) * 29;
  }, -1);
  return (
    <>
      <group ref={body}>
        <Airframe cockpit={!!a.seat} ship={s} light={!!a.light} />
        <group ref={rotor} position={[0, 4.15, 0]}><Blades inside={!!a.seat} /></group>
        {!!a.light && <group position={[0, 0.91, -2.7]} rotation-x={0.48}><InkLamp slot={0} color="#d8f0ff" reach={230} power={4 * a.light} to={[0, -1, 0]} spread={0.2} /></group>}
      </group>
      <Wash s={s} />
    </>
  );
}

/** A kite flight over the city, as in the festival. `steer` plays the part of the hand on the string. */
function KiteRun({ a, reel, park, buildings }: { a: Of<"kite">; reel: Reel; park: LayoutRect; buildings: PositionedBuilding[] }) {
  const { course, show, run } = useMemo(() => {
    const course = makeCourse(park, buildings, a.seed) as Course, dx = a.to[0] - a.from[0], dz = a.to[1] - a.from[1], long = Math.hypot(dx, dz), k = long / course.distance;
    Object.assign(course, { x: a.from[0], z: a.from[1], altitude: a.height, yaw: Math.atan2(-dx, -dz), distance: long, gates: course.gates.map((g) => ({ ...g, d: g.d * k })) });
    return { course, show: basant(course), run: newRun() };
  }, [a, park, buildings]);
  useEffect(() => () => show.dispose(), [show]);
  const rest = useRef(0);
  useFrame((_, dt) => {
    rest.current += Math.min(dt, 0.1);
    while (rest.current >= 1 / 60) { rest.current -= 1 / 60; const [h, v] = a.steer(reel.t); flyOn(run, course, h, v); }
    show.update(run, null, dt);
  });
  return <group position={[course.x, course.altitude, course.z]} rotation-y={course.yaw}><primitive object={show.group} /></group>;
}

function Prop({ a, reel }: { a: Of<"object">; reel: Reel }) {
  const o = useMemo(() => a.make(T), [a]);
  useFrame(() => a.every?.(o, reel.t));
  return <primitive object={o} />;
}

/** Who plays in a room: cars, people and things made by hand. */
export function RoomCast({ shot, reel }: { shot: Shot; reel: Reel }) {
  return (
    <>
      {shot.cast?.map((a, i) => (a.kind === "car" ? <Star key={i} a={a} reel={reel} /> : a.kind === "cars" ? <Extras key={i} a={a} reel={reel} /> : a.kind === "people" ? <Crowd key={i} a={a} reel={reel} /> : a.kind === "object" ? <Prop key={i} a={a} reel={reel} /> : null))}
    </>
  );
}

export function Cast({ shot, reel, graph, space, park, buildings }: { shot: Shot; reel: Reel; graph: RoadGraph; space: Space; park: LayoutRect; buildings: PositionedBuilding[] }) {
  return (
    <>
      {shot.cast?.map((a, i) => {
        if (a.kind === "car") return <Star key={i} a={a} reel={reel} />;
        if (a.kind === "cars") return <Extras key={i} a={a} reel={reel} />;
        if (a.kind === "traffic") return <Drivers key={i} a={a} reel={reel} graph={graph} space={space} />;
        if (a.kind === "people") return <Crowd key={i} a={a} reel={reel} />;
        if (a.kind === "helicopter") return <Kestrel key={i} a={a} reel={reel} />;
        if (a.kind === "kite") return <KiteRun key={i} a={a} reel={reel} park={park} buildings={buildings} />;
        return <Prop key={i} a={a} reel={reel} />;
      })}
    </>
  );
}
