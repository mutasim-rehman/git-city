import { atGate, crossGate, endVisit, visit } from "@/game/world/visit";
import {inputCode} from "@/game/input/bindings";
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as T from "three";
import { stops, route, coats, green, type Profile } from "@/game/post";
import { rainfall } from "./Surfaces";
import { ground, onCar, type Space, type Point } from "@/game/airspace";
import { surface } from "@/lib/city/relief";
import { stroller } from "@/game/world/plough";
import { enter, floorAt, leave } from "@/game/world/indoors";
import { shelter } from "@/game/world/shelter";
import { pool } from "@/game/world/motorpool";
import { useLook, sample, typing } from "@/game/input/FreeLook";
import type { Life } from "./Post";
import { drawStop } from "@/ink/build/booths";
import { solid } from "@/ink/build/masonry";
import { Press } from "@/ink/build/press";
import { bentLabel } from "./bend";
import { ChalkRing, Kite } from "./Kites";
import { gait, Person, type Act, type Outfit } from "./People";
import { buildBus } from "@/game/content/vehicles/painted";
import { bodyShadow, movingCoach } from "@/game/content/coachInk";
import { dressDriver } from "@/game/content/Cabin";

/** The player's own look follows the wardrobe choices saved in their profile. */
export function outfitOf(p: Profile): Outfit {
  return {
    look: p.hat ? "courierCap" : "courier",
    top: coats[p.coat]!,
    bottom: "#4b4238",
    skin: ["#b57a52", "#d6a27a", "#8a5638"][p.skin]!,
    hair: "#1d1a1e",
    accent: p.coat === 1 || p.coat === 4 ? "#2f6b6f" : "#d9962e",
    trim: "#9a7650",
    face: 2,
    seed: 0.2,
  };
}
export function Figure({ profile, act }: { profile: Profile; act?: React.RefObject<Act> }) {
  const outfit = useMemo(() => outfitOf(profile), [profile]);
  return (
    <group rotation-y={Math.PI}>
      <Person outfit={outfit} act={act} />
    </group>
  );
}
export type Walker = Point & { yaw: number; speed: number; y: number };
export function WalkerRig({
  walker: initial,
  l,
  space,
  park,
  pose,
  active,
}: {
  walker: Walker;
  l: Life;
  space: Space;
  park: Point & { yaw: number; size?: readonly number[] };
  pose: (p: Walker) => void;
  active: boolean;
}) {
  const state = useRef(initial);
  useEffect(() => endVisit, []);
  const avatar = useRef<T.Group>(null),
    keys = useRef(new Set<string>()),
    bounce = useRef({height:0,velocity:0}),
    stride = useRef(0),
    stoop = useRef(0),
    boom = useRef(6.8),
    act = useRef<Act>({ phase: 0, stride: 0, pose: 0 }),
    look = useLook(active);
  const target = useMemo(() => new T.Vector3(), []),
    eye = useMemo(() => new T.Vector3(), []);
  useEffect(() => {
    const held = keys.current;
    function down(e: KeyboardEvent) {
      if (active && !typing(e) && !e.repeat && e.code === "KeyL" && shelter.here) {
        const {home,room} = shelter.here;
        const key = home.r.key + "/" + room.key;
        if (!visit.dimmed.delete(key)) visit.dimmed.add(key);
        visit.refresh?.();
      }
      if (active && !typing(e) && !e.repeat && e.code === "KeyI") visit.requested = true;
      if(active&&!typing(e)&&!e.repeat&&inputCode(e)==="Space"&&!bounce.current.height)bounce.current.velocity=5.4;
      if (active && !typing(e)) held.add(inputCode(e));
    }
    function up(e: KeyboardEvent) {
      held.delete(inputCode(e));
    }
    const reset = () => held.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    document.addEventListener("pointerlockchange", reset);
    return () => {
      reset();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
      document.removeEventListener("pointerlockchange", reset);
    };
  }, [active]);
  useEffect(() => () => { stroller.live = false; leave(); }, [active]);
  useFrame(({ camera }, dt) => {
    if (!active) return;
    const w = state.current;
    visit.gate = l.riding || visit.active ? null : atGate(w.x,w.z);
    if (visit.requested) {
      visit.requested = false;
      if (!l.riding && !bounce.current.height && crossGate(w,space)) {
        w.speed = 0;
        avatar.current!.rotation.y = w.yaw;
      }
    }
    dt = Math.min(0.08, dt);
    const a = sample(look.current, dt, false),
      k = (code: string) => Number(keys.current.has(code)),
      heading = w.yaw + a.yaw;
    w.yaw += (k("ArrowLeft") - k("ArrowRight")) * dt * 2;
    const f = k("KeyW") - k("KeyS"),
      r = k("KeyD") - k("KeyA"),
      n = Math.hypot(f, r);
    const model = avatar.current!,
      bus = route(l.time.current);
    if (l.riding) {
      w.x = bus.x;
      w.z = bus.z;
      w.y = 0;
      w.speed = 0;
    } else {
      const speed = n ? (k("ShiftLeft") || k("ShiftRight") ? 9 : 4.4) : 0;
      w.speed = T.MathUtils.damp(w.speed, speed, 13, dt);
      const yaw = heading - Math.atan2(r, f);
      if (n) stroller.yaw = yaw;
      stroller.moving = n > 0;
      if (n) {
        model.rotation.y +=
          Math.atan2(
            Math.sin(yaw - model.rotation.y),
            Math.cos(yaw - model.rotation.y),
          ) *
          (1 - Math.exp(-dt * 16));
        const clear = (x: number, z: number) => {
          const feet = w.y - bounce.current.height, h = floorAt(x, z, feet);
          return (
            Math.abs(x) < 4190 &&
            Math.abs(z) < 4190 &&
            h >= surface(x, z) &&
            Math.abs(h - feet) < 1.25 &&
            !space.hitsInterval(x, z, 0.4, h + 0.2, h + 1.85) &&
            (!!visit.active || (!(
              Math.abs(x - bus.x) < 1.85 &&
              Math.abs(z - bus.z) < 5.3 &&
              Math.abs(x - bus.x) <= Math.abs(w.x - bus.x) &&
              Math.abs(z - bus.z) <= Math.abs(w.z - bus.z)
            ) &&
            (!onCar(park, x, z) || onCar(park, w.x, w.z)) &&
            (!pool.blocks(x, z) || pool.blocks(w.x, w.z)) &&
            !stops.some(
              (s,i) => (Math.abs(x - s.x - 3) < 2.5 && Math.abs(z - s.z) < 2.85) ||
                (i < 4 && Math.hypot(x-s.x+.45,z-s.z-4.85) < .55) ||
                Math.hypot(x-s.x,z-s.z) < .72,
            ) &&
            !space.traffic.some((p) => Math.hypot(x - p.x, z - p.z) < 2.2)))
          );
        };
        const x = w.x - Math.sin(yaw) * w.speed * dt,
          z = w.z - Math.cos(yaw) * w.speed * dt;
        if (clear(x, w.z)) w.x = x;
        if (clear(w.x, z)) w.z = z;
      }
      w.y = floorAt(w.x, w.z, w.y - bounce.current.height);
    }
    stroller.live = !l.riding;
    stroller.x = w.x;
    stroller.z = w.z;
    stroller.y = w.y;
    if (l.riding) leave(); else enter(w.x, w.y, w.z, dt);
    const jump=bounce.current;
    jump.velocity-=dt*15;
    jump.height=Math.max(0,jump.height+jump.velocity*dt);
    if(!jump.height)jump.velocity=0;
    w.y+=jump.height;
    const step = gait(w.speed);
    stride.current += dt * (w.speed > 0.2 ? step.turn : 1.2);
    act.current.phase = stride.current;
    act.current.stride = w.speed > 0.2 ? step.stride : 0;
    act.current.umbrella = rainfall.value > 0.12 && !shelter.here;
    // Pavements are drawn a hand's width above the plan.
    model.position.set(w.x, w.y + (!shelter.here && ground(w.x, w.z) === 0 ? 0.09 : 0.02), w.z);
    target.set(w.x, w.y + (l.riding ? 3.7 : 2.3), w.z);
    // Indoors the camera walks closer behind you.
    boom.current = T.MathUtils.damp(boom.current, shelter.here ? Math.min(6.4, 2.4 + shelter.here.room.high * 0.55) : 6.8, 4, dt);
    const d = l.riding ? 17 : l.first ? 0 : boom.current * a.zoom,
      p = T.MathUtils.clamp(a.pitch + (l.first ? 0 : 0.2), -1.3, 1.45);
    eye.set(
      w.x + Math.sin(heading) * d * Math.cos(p),
      target.y + Math.sin(p) * d,
      w.z + Math.cos(heading) * d * Math.cos(p),
    );
    if (shelter.here) space.clipIndoors(eye, target);
    else space.clip(eye, target, [...space.traffic, park], true);
    // Retract the boom where it crosses the shuttle body, a post counter or the face of who works there.
    let low = 0;
    if (!l.riding && d > 0) {
      const steps = Math.ceil(d / 0.18),
        faces = stops.filter((q) => Math.hypot(q.x - w.x, q.z - w.z) > 1.4);
      for (let step = 1; step <= steps; step++) {
        const f = step / steps,
          x = w.x + (eye.x - w.x) * f,
          z = w.z + (eye.z - w.z) * f;
        if (
          (Math.abs(bus.x - x) < 1.93 && Math.abs(bus.z - z) < 5.5) ||
          stops.some(
            (q) => Math.abs(q.x + 3 - x) < 2.55 && Math.abs(q.z - z) < 2.9,
          ) ||
          faces.some((q) => Math.hypot(q.x - x, q.z - z) < 1.2)
        ) {
          eye.lerp(target, 1 - (step - 1) / steps);
          break;
        }
        // The counter's awning hangs over the pavement. The eye goes below it.
        if (stops.some((q) => x > q.x - 0.6 && x < q.x + 1.7 && Math.abs(q.z - z) < 3))
          low = Math.max(low, eye.y - target.y - (2.5 - target.y) / f);
      }
    }
    stoop.current = T.MathUtils.damp(stoop.current, low, 14, dt);
    eye.y -= stoop.current;
    const tilt = stoop.current > 0.01 ? Math.atan2(eye.y - target.y, Math.hypot(eye.x - w.x, eye.z - w.z)) : p;
    model.visible = !l.first && !l.riding && eye.distanceTo(target) > 1;
    camera.position.copy(eye);
    camera.rotation.set(-tilt, heading, 0, "YXZ");
    pose({ ...w, yaw: heading });
  });
  return (
    <group ref={avatar}>
      <Figure profile={l.profile} act={act} />
    </group>
  );
}
/** The shop's name, lettered by hand on the curved board. */
function Board({ i }: { i: number }) {
  const t = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.font = "900 84px Georgia, 'Times New Roman', serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const wide = Math.min(470, g.measureText(stops[i].sign).width);
    g.fillStyle = "#1a1c1f";
    g.fillText(stops[i].sign, 261, 73, wide);
    g.fillStyle = "#f7e6bf";
    g.fillText(stops[i].sign, 256, 68, wide);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }, [i]);
  useEffect(() => () => t.dispose(), [t]);
  return (
    <mesh position={[1.51, 4.66, 0]} rotation-y={-Math.PI / 2} renderOrder={2}>
      <planeGeometry args={[4.4, 1.1]} />
      <meshBasicMaterial map={t} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
}
/** Who waits at the counter, on the same tag as the other drivers. You read it from close by only. */
function NameTag({ name, paint }: { name: string; paint: string }) {
  const at = useRef<T.Group>(null),
    tag = useRef<HTMLDivElement>(null),
    spot = useMemo(() => new T.Vector3(), []);
  useFrame(({ camera }) => {
    if (at.current && tag.current) tag.current.style.opacity = at.current.getWorldPosition(spot).distanceTo(camera.position) < 70 ? "1" : "0";
  });
  return (
    <group ref={at} position={[0, 3.05, 0]}>
      <Html center calculatePosition={bentLabel} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
        <div ref={tag} className="peer-tag">
          <i style={{ background: paint }} />
          {name}
        </div>
      </Html>
    </group>
  );
}

function Market({
  i,
  open,
  goal,
}: {
  i: number;
  open: boolean;
  goal: boolean;
}) {
  const s = stops[i],
    booth = useMemo(() => {
      const p = new Press();
      p.at(3, 0.08, 0, -Math.PI / 2, () => drawStop(p, i, s.color, open));
      return solid(p.done());
    }, [i, open, s.color]);
  useEffect(() => () => booth.geometry.dispose(), [booth]);
  const local = useMemo(
    () => ({
      coat: (i + 1) % 6,
      skin: i % 3,
      hat: i % 2 === 0,
      carrying: false,
      done: 0,
      daily: 0,
      posted: 0,
      credits: 0,
    }),
    [i],
  );
  return (
    <group position={[s.x, 0, s.z]}>
      <primitive object={booth} />
      <Board i={i} />
      <group rotation-y={Math.PI / 2}>
        <Figure profile={local} />
      </group>
      {goal && (
        <>
          <group position={[0, 0.14, 0]}><ChalkRing radius={2.6} width={0.2} /></group>
          <NameTag name={s.person} paint={s.color} />
          <Kite at={[0, 3.6, 0]} paint="#c93c3e" second="#e9ae3c" high={3.4} least={0.7} tied={false} />
        </>
      )}
    </group>
  );
}
export function PostScene({ space, l }: { space: Space; l: Life }) {
  useEffect(() => dressDriver(outfitOf(l.profile)), [l.profile]);
  useEffect(()=>{
    const clear=stops.flatMap((s,i)=>[
      space.add(s.x+3,s.z,1.45,2.45,2.92,"counter",s.name),
      space.add(s.x+1.22,s.z,.43,2.475,1.09,"counter",s.name+" shelf"),
      ...(i<4?[space.add(s.x-.45,s.z+4.85,.09,.09,3.4,"pole",s.name+" bus sign")]:[])
    ]);
    return ()=>clear.forEach(remove=>remove());
  },[space]);
  const bus = useRef<T.Group>(null),
    signal = useRef<T.Group>(null),
    model = useMemo(() => ({ body: buildBus(), coach: movingCoach(), roll: 0 }), []);
  useEffect(() => () => { model.body.dispose(); model.coach.dispose(); }, [model]);
  useFrame((_, dt) => {
    if (!l.page) l.time.current += Math.min(dt, 0.1);
    const t = l.time.current,
      b = route(t);
    // HUD bus clock only needs whole-second React updates; 3D uses l.time.current.
    if (!l.page && Math.floor(t) !== Math.floor(t - Math.min(dt, 0.1)))
      l.setSeconds(t);
    const went = Math.hypot(b.x - bus.current!.position.x, b.z - bus.current!.position.z);
    bus.current!.position.set(b.x, 0.06, b.z);
    if (went < 4) model.roll = (model.roll + went / 0.74) % (Math.PI * 200);
    model.coach.wheel.value.set(model.roll, 0);
    model.coach.state.value.y = went < dt * 1.5 ? 1 : 0;
    bus.current!.rotation.y = (b.side > 0 ? 0 : Math.PI) + b.angle;
    signal.current!.children.forEach((s, i) => {
      s.children[0].visible = green(0, (Math.floor(i / 2) + 3) * -105, t);
      s.children[1].visible = !s.children[0].visible;
    });
  });
  return (
    <>
      {stops.map((s, i) => (
        <Market
          key={i}
          i={i}
          open={i <= l.profile.done}
          goal={!l.cue&&i === l.target}
        />
      ))}
      <group ref={bus}>
        <mesh geometry={model.body} material={model.coach.material} customDepthMaterial={bodyShadow} castShadow receiveShadow />
      </group>
      <group ref={signal}>
        {[3, 4, 5, 6, 7, 8].flatMap((n) =>
          [-1, 1].map((side) => (
            <group
              key={n * side}
              position={[14 * side - 1.2 * side, 0, -105 * n + 15 * side]}
            >
              {["#2fb98a", "#e0452f"].map((c, i) => (
                <mesh key={c} position={[0, i ? 6.65 : 5.15, 0]}>
                  <boxGeometry args={[0.46, 0.46, 0.84]} />
                  <meshBasicMaterial color={c} toneMapped={false} />
                </mesh>
              ))}
            </group>
          )),
        )}
      </group>
    </>
  );
}
