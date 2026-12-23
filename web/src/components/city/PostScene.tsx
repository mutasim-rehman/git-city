import {inputCode} from "@/game/input/bindings";
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { stops, route, coats, green, type Profile } from "@/game/post";
import { rainfall } from "./Surfaces";
import { ground, distance, type Space, type Point } from "@/game/airspace";
import { surface } from "@/lib/city/relief";
import { useLook, sample, typing } from "@/game/input/FreeLook";
import type { Life } from "./Post";
import type { InkMode } from "./ink/Mode";
import {
  InkPerson,
  updateInkWalkerPose,
  type InkWalkerPivots,
} from "./ink/Person";

function kit() {
  const parts: T.BufferGeometry[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0,
    angle = 0,
    wheel = false,
  ) {
    const g = wheel
      ? new T.CylinderGeometry(h, h, w, 24).rotateZ(Math.PI / 2).toNonIndexed()
      : r
        ? new RoundedBoxGeometry(w, h, d, 1, r)
        : new T.BoxGeometry(w, h, d).toNonIndexed();
    g.deleteAttribute("uv");
    g.rotateY(angle);
    g.translate(x, y, z);
    const c = new T.Color(color),
      data = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) c.toArray(data, i);
    g.setAttribute("color", new T.BufferAttribute(data, 3));
    parts.push(g);
  }
  return { box, finish: () => mergeGeometries(parts) };
}
const ink = "#253248",
  ivory = "#fff1ca";
function person(p: Profile) {
  const { box, finish } = kit(),
    skin = ["#a96747", "#f2b486", "#643e35"][p.skin],
    c = coats[p.coat];
  box(0, 1.11, 0, 0.58, 0.72, 0.39, c, 0.09);
  box(0, 0.84, 0, 0.56, 0.13, 0.41, ink);
  box(0, 1.71, 0, 0.49, 0.51, 0.45, skin, 0.11);
  box(0, 1.87, 0.04, 0.54, 0.28, 0.49, "#422f31", 0.08);
  for (const s of [-1, 1]) {
    box(0.117 * s, 1.7, -0.23, 0.045, 0.063, 0.022, ink);
    box(0.237 * s, 1.78, 0.08, 0.05, 0.22, 0.25, "#422f31");
  }
  if (p.hat) {
    box(0, 2, 0, 0.59, 0.25, 0.56, c, 0.09);
    box(0, 1.91, -0.19, 0.58, 0.065, 0.47, ink, 0.03);
  }
  box(0, 1.435, 0, 0.61, 0.115, 0.45, ivory, 0.055);
  box(0, 1.12, 0.26, 0.54, 0.5, 0.25, "#77452f", 0.055);
  box(0, 1.19, 0.4, 0.53, 0.23, 0.04, "#ce833c", 0.02);
  box(0, 1.11, 0.43, 0.09, 0.11, 0.03, ivory);
  if (p.carrying) box(0, 1.39, 0.3, 0.38, 0.19, 0.045, "#fffadc");
  return finish();
}
function limb(leg: boolean, c: string) {
  const { box, finish } = kit();
  box(0, -0.29, 0, 0.212, 0.65, 0.24, leg ? ink : c, 0.06);
  box(
    0,
    -0.635,
    leg ? -0.055 : 0,
    0.212,
    0.19,
    leg ? 0.36 : 0.21,
    leg ? "#202234" : "#593b36",
    0.04,
  );
  if (leg) box(0, -0.72, -0.055, 0.224, 0.07, 0.37, ivory, 0.022);
  return finish();
}
export function Figure({ profile }: { profile: Profile }) {
  const g = useMemo(
    () => [person(profile), limb(true, ink), limb(false, coats[profile.coat])],
    [profile],
  );
  return (
    <>
      {[0, 1, 1, 2, 2].map((k, i) => (
        <mesh
          key={i}
          geometry={g[k]}
          position={
            k === 0
              ? [0, 0, 0]
              : [
                  (i % 2 ? -1 : 1) * (k === 1 ? 0.15 : 0.38),
                  k === 1 ? 0.77 : 1.35,
                  0,
                ]
          }
          castShadow
        >
          <meshStandardMaterial vertexColors />
        </mesh>
      ))}
    </>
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
  inkMode = "off",
}: {
  walker: Walker;
  l: Life;
  space: Space;
  park: Point;
  pose: (p: Walker) => void;
  active: boolean;
  inkMode?: InkMode;
}) {
  const state = useRef(initial);
  const avatar = useRef<T.Group>(null),
    inkPivots = useRef<InkWalkerPivots>({
      root: null,
      torso: null,
      head: null,
      leftArm: null,
      rightArm: null,
      leftLeg: null,
      rightLeg: null,
      satchel: null,
    }),
    keys = useRef(new Set<string>()),
    bounce = useRef({height:0,velocity:0}),
    stride = useRef(0),
    look = useLook(active);
  const target = useMemo(() => new T.Vector3(), []),
    eye = useMemo(() => new T.Vector3(), []);
  useEffect(() => {
    const held = keys.current;
    function down(e: KeyboardEvent) {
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
  useFrame(({ camera }, dt) => {
    if (!active) return;
    const w = state.current;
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
      if (n) {
        model.rotation.y +=
          Math.atan2(
            Math.sin(yaw - model.rotation.y),
            Math.cos(yaw - model.rotation.y),
          ) *
          (1 - Math.exp(-dt * 16));
        const clear = (x: number, z: number) => {
          const h = ground(x, z);
          return (
            Math.abs(x) < 4190 &&
            Math.abs(z) < 4190 &&
            h >= surface(x, z) &&
            Math.abs(h - (w.y-bounce.current.height)) < 1.25 &&
            !space.hitsInterval(x, z, 0.4, h + 0.2, h + 1.85) &&
            !(
              Math.abs(x - bus.x) < 1.85 &&
              Math.abs(z - bus.z) < 5.3 &&
              Math.abs(x - bus.x) <= Math.abs(w.x - bus.x) &&
              Math.abs(z - bus.z) <= Math.abs(w.z - bus.z)
            ) &&
            distance({ x, z }, park) > 2.15 &&
            !stops.some(
              (s,i) => (Math.abs(x - s.x - 3) < 2.5 && Math.abs(z - s.z) < 2.85) ||
                (i < 4 && Math.hypot(x-s.x+2.35,z-s.z-4.85) < .55) ||
                Math.hypot(x-s.x,z-s.z) < .72,
            ) &&
            !space.traffic.some((p) => Math.hypot(x - p.x, z - p.z) < 2.2)
          );
        };
        const x = w.x - Math.sin(yaw) * w.speed * dt,
          z = w.z - Math.cos(yaw) * w.speed * dt;
        if (clear(x, w.z)) w.x = x;
        if (clear(w.x, z)) w.z = z;
      }
      w.y = ground(w.x, w.z);
    }
    const jump=bounce.current;
    jump.velocity-=dt*15;
    jump.height=Math.max(0,jump.height+jump.velocity*dt);
    if(!jump.height)jump.velocity=0;
    w.y+=jump.height;
    stride.current += dt * w.speed * 1.85;
    const swing = Math.sin(stride.current) * Math.min(0.79, w.speed * 0.12);
    if (inkMode === "slice") {
      // INK-14: Planted-foot named-pivot animation (zero indexed children coupling!)
      const aheadX = w.x - Math.sin(model.rotation.y) * 0.6;
      const aheadZ = w.z - Math.cos(model.rotation.y) * 0.6;
      const slopePitch = Math.atan2(ground(aheadX, aheadZ) - ground(w.x, w.z), 0.6);
      model.position.set(w.x, w.y + (l.riding ? 0.85 : 0.02), w.z);
      updateInkWalkerPose(inkPivots.current, {
        stridePhase: stride.current,
        speed: w.speed,
        jumpHeight: bounce.current.height,
        seated: l.riding,
        slopePitch,
        elapsedSec: performance.now() * 0.001,
      });
    } else {
      model.position.set(w.x, w.y + 0.14 + Math.abs(swing) * 0.12, w.z);
      model.children.forEach((o, i) => {
        if (i > 0 && i < 5) o.rotation.x = (i === 1 || i === 4 ? 1 : -1) * swing;
      });
    }
    target.set(w.x, w.y + (l.riding ? 3.7 : 1.65), w.z);
    const d = l.riding ? 17 : l.first ? 0 : 5.5 * a.zoom,
      p = T.MathUtils.clamp(a.pitch + (l.first ? 0 : 0.2), -1.3, 1.45);
    eye.set(
      w.x + Math.sin(heading) * d * Math.cos(p),
      target.y + Math.sin(p) * d,
      w.z + Math.cos(heading) * d * Math.cos(p),
    );
    space.clip(eye, target, [...space.traffic, park]);
    // Retract the boom where it crosses the shuttle body or a post counter.
    if (!l.riding && d > 0) {
      const steps = Math.ceil(d / 0.18);
      for (let step = 1; step <= steps; step++) {
        const f = step / steps,
          x = w.x + (eye.x - w.x) * f,
          z = w.z + (eye.z - w.z) * f;
        if (
          (Math.abs(bus.x - x) < 1.93 && Math.abs(bus.z - z) < 5.5) ||
          stops.some(
            (q) => Math.abs(q.x + 3 - x) < 2.55 && Math.abs(q.z - z) < 2.9,
          )
        ) {
          eye.lerp(target, 1 - (step - 1) / steps);
          break;
        }
      }
    }
    model.visible = !l.first && !l.riding && eye.distanceTo(target) > 1;
    camera.position.copy(eye);
    camera.rotation.set(-p, heading, 0, "YXZ");
    pose({ ...w, yaw: heading });
  });
  return (
    <group ref={avatar}>
      {inkMode === "slice" ? (
        <InkPerson profile={l.profile} pivotsRef={inkPivots} firstPerson={l.first} />
      ) : (
        <Figure profile={l.profile} />
      )}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.012, 0]}
        scale={[0.5, 0.33, 1]}
      >
        <circleGeometry args={[1, 16]} />
        <meshBasicMaterial
          color="#291b25"
          transparent
          opacity={0.29}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
function kiosk(i: number, open: boolean) {
  const { box, finish } = kit(),
    c = stops[i].color;
  if (i < 4) {
    box(-2.35, 1.6, 4.85, 0.11, 3.2, 0.11, ink);
    box(-2.35, 3, 4.85, 0.9, 0.9, 0.12, "#148976", 0.09);
    box(-2.35, 3, 4.85, 0.56, 0.42, 0.16, ivory);
    box(-2.35, 3.04, 4.85, 0.4, 0.21, 0.18, ink);
  }
  // Stone apron and curved rear promenade.
  box(2, 0.043, 0, 6, 0.108, 11.6, "#beafa1");
  for (let j = -14; j <= 14; j++) {
    const x = 3 + 5 * Math.max(0, 1 - Math.abs(j) / 14);
    box(x, 0.072, j, 3.45, 0.08, 1.03, "#cebfaa");
    if (Math.abs(j) % 5 === 3) {
      box(x + 2, 0.31, j, 0.8, 0.54, 2, ink);
      box(x + 2, 0.74, j, 0.92, 0.5, 2.15, "#49754a", 0.2);
      for (const k of [-1, 0, 1])
        box(x + 2, 1, j + k * 0.48, 0.24, 0.18, 0.24, k ? c : ivory, 0.06);
    }
  }
  box(3, 1.46, 0, 2.9, 2.92, 4.9, ink, 0.09);
  box(1.51, 1.82, 0, 0.15, 1.8, 4.5, open ? "#ffb953" : "#56637a");
  box(1.22, 1, 0, 0.86, 0.17, 4.95, ivory);
  box(1.43, 0.5, 0, 0.32, 1, 4.75, c);
  if (open && i === 1)
    for (let j = 0; j < 5; j++)
      box(0.71, 1.31, -1.85 + j * 0.34, 0.68, 0.32, 0.29, "#dc893c", 0.12);
  if (open && i === 3)
    for (const j of [-1, 0, 1]) {
      box(1.07, 2.44, j, 0.035, 0.62, 0.57, ivory);
      box(1.03, 2.47, j, 0.035, 0.45, 0.48, j ? "#41556a" : "#b76139");
    }
  if (i === 0) {
    box(-0.6, 0.75, -3.4, 1.06, 1.5, 1.03, c, 0.16);
    box(-1.14, 1, -3.4, 0.05, 0.19, 0.72, ink);
    box(-1.14, 0.67, -3.4, 0.05, 0.3, 0.43, ivory);
  }
  for (let j = -5; j <= 5; j++) {
    box(1.69, 2.91, j * 0.46, 3.85, 0.19, 0.46, j % 2 ? c : ivory);
    box(-0.18, 2.72, j * 0.46, 0.15, 0.4, 0.46, j % 2 ? c : ivory);
    if (open && i !== 1)
      box(
        1.05,
        1.14 + (j % 3) * 0.055,
        j * 0.38,
        0.22,
        0.38 + (j % 3) * 0.11,
        0.25,
        j % 2 ? "#f68740" : "#34826b",
        0.04,
      );
    else if (!open) box(1.39, 1.8 + j * 0.137, 0, 0.08, 0.023, 4.4, ink);
  }
  box(2.9, 3.14, 0, 3, 0.25, 5.15, c);
  if (open)
    for (const z of [-3.8, 3.8]) {
      box(1, 0.47, z, 0.14, 0.94, 0.14, ink);
      box(1, 0.94, z, 1.4, 0.14, 1.4, ivory);
      box(1, 1.9, z, 0.07, 1.9, 0.07, ink);
      box(1, 2.8, z, 2.55, 0.27, 2.55, c, 0.12);
      for (const x of [-0.1, 2.1]) box(x, 0.32, z, 0.57, 0.64, 0.57, c, 0.09);
    }
  return finish();
}
function Board({ i }: { i: number }) {
  const t = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 112;
    const g = c.getContext("2d")!;
    g.fillStyle = ink;
    g.fillRect(0, 0, 512, 112);
    g.fillStyle = ivory;
    g.font = "bold 76px sans-serif";
    g.textAlign = "center";
    g.fillText(stops[i].sign, 256, 83);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }, [i]);
  useEffect(() => () => t.dispose(), [t]);
  return (
    <mesh position={[1.32, 3.62, 0]} rotation-y={-Math.PI / 2}>
      <planeGeometry args={[4.65, 1]} />
      <meshBasicMaterial map={t} side={T.DoubleSide} />
    </mesh>
  );
}
function ResidentName({name}:{name:string}) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 112;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.roundRect(0,0,384,112,56);
    ctx.fill();
    ctx.fillStyle = "#ffdc83";
    ctx.font = "bold 70px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(name,192,81);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  },[name]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return <sprite position={[-.32,2.53,0]} scale={[1.84,.54,1]} renderOrder={20}>
    <spriteMaterial map={texture} depthWrite={false} depthTest={false} transparent />
  </sprite>;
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
    g = useMemo(() => kiosk(i, open), [i, open]);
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
      <mesh geometry={g} castShadow receiveShadow>
        <meshStandardMaterial vertexColors />
      </mesh>
      <Board i={i} />
      {open && <group position={[.85,2.92,0]}>
        {[-2,-1,0,1,2].map(n => <mesh key={n} position={[0,.045*n*n,n]}>
          <sphereGeometry args={[.13,8,6]} />
          <meshBasicMaterial color="#ffe092" />
        </mesh>)}
      </group>}
      <group rotation-y={Math.PI / 2}>
        <Figure profile={local} />
      </group>
      {goal && (
        <>
          <mesh position={[0, 0.08, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[2.4, 2.54, 40]} />
            <meshBasicMaterial color="#ffdb65" />
          </mesh>
          <ResidentName name={s.person}/>
          <mesh position={[0, 3.5, 0]}>
            <octahedronGeometry args={[0.36]} />
            <meshBasicMaterial color="#ffdf73" />
          </mesh>
        </>
      )}
    </group>
  );
}
function busModel() {
  const { box, finish } = kit();
  const jade = "#09726f",
    sun = "#ffb13d",
    trim = "#f6d79b",
    rubber = "#152032";
  box(0, 1.88, 0, 3, 3.12, 10, jade, 0.33);
  box(0, 2.55, 0, 3.045, 1.97, 10.04, ivory, 0.31);
  box(0, 2.48, 0, 3.07, 1.44, 10.09, "#183246", 0.27);
  box(0, 3.5, 0, 3.03, 0.21, 9.94, sun, 0.095);
  box(0, 3.71, 0.85, 2.21, 0.31, 4.4, "#e4ceaa", 0.14);
  for (let i = -5; i <= 5; i++)
    box(0, 3.88, 0.85 + i * 0.32, 1.68, 0.04, 0.13, ink);
  for (const side of [-1, 1]) {
    for (let j = -4; j <= 4; j += 2) {
      box(side * 1.55, 2.49, j, 0.065, 1.52, 0.105, ivory);
      if (j < 4)
        box(side * 1.54, 2.62, j + 1, 0.028, 0.97, 1.8, "#396178", 0.012);
    }
    box(side * 1.556, 2.89, 0, 0.04, 0.055, 8.7, ink);
    box(side * 1.52, 1.44, 0, 0.048, 0.11, 9.6, sun);
    box(side * 1.73, 2.83, -4.55, 0.51, 0.07, 0.08, ink);
    box(side * 1.94, 2.67, -4.55, 0.23, 0.47, 0.18, jade, 0.08);
    for (const z of [-3, 3]) {
      for (const [x, r, c] of [
        [1.38, 0.68, rubber],
        [1.59, 0.41, trim],
        [1.62, 0.29, jade],
        [1.65, 0.15, sun],
      ] as const)
        box(side * x, 0.66, z, x === 1.38 ? 0.49 : 0.055, r, 1, c, 0, 0, true);
    }
    box(0, 0.57, side * 5.03, 2.94, 0.21, 0.25, rubber, 0.09);
    box(0, 1.49, side * 5.015, 2.93, 0.084, 0.07, sun);
    box(0, 0.85, side * 5.04, 0.81, 0.28, 0.06, trim, 0.025);
    for (const x of [-1, 1]) {
      box(x * 1.14, 1.09, side * 5, 0.39, 0.69, 0.13, rubber, 0.064);
      for (const y of [0.92, 1.22])
        box(
          x * 1.14,
          y,
          side * 5.08,
          0.265,
          0.208,
          0.075,
          side < 0 ? ivory : y > 1 ? sun : "#ff4538",
          0.035,
        );
    }
    box(0, 2.55, 5.046, 2.38, 1.04, 0.04, "#325570");
    box(0, 2.92, side * 5.08, 1.87, 0.45, 0.08, rubber, 0.04);
    for (let i = -3; i <= 3; i++)
      box(i * 0.14, 1.18, side * 5.028, 0.065, 0.28, 0.035, ink);
  }
  return finish();
}
function Destination() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 104;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#152537";
    ctx.fillRect(0, 0, 512, 104);
    ctx.font = "bold 62px monospace";
    ctx.fillStyle = "#ffcf73";
    ctx.fillText("01  MERIDIAN", 27, 74);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={[0, 2.92, 5.129]}>
      <planeGeometry args={[1.82, 0.39]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}
export function PostScene({
  space,
  l,
  night,
  pose,
}: {
  space:Space;
  l: Life;
  night: boolean;
  pose: Point | null;
}) {
  useEffect(()=>{
    const clear=stops.flatMap((s,i)=>[
      space.add(s.x+3,s.z,1.45,2.45,2.92,"counter",s.name),
      space.add(s.x+1.22,s.z,.43,2.475,1.09,"counter",s.name+" shelf"),
      ...(i<4?[space.add(s.x-2.35,s.z+4.85,.055,.055,3.2,"pole",s.name+" bus sign")]:[])
    ]);
    return ()=>clear.forEach(remove=>remove());
  },[space]);
  const paths=useRef(new Map<number,{x:number;z:number;dir:number;pause:number}>());
  const bus = useRef<T.Group>(null),
    signal = useRef<T.Group>(null),
    people = useRef<T.InstancedMesh>(null),
    geometry = useMemo(() => busModel(), []);
  const o = useMemo(() => new T.Object3D(), []),
    color = useMemo(() => new T.Color(), []);
  useFrame((_, dt) => {
    if (!l.page) l.time.current += Math.min(dt, 0.1);
    const t = l.time.current,
      b = route(t);
    if (
      Math.floor(t * 5) !== Math.floor((t - Math.min(dt, 0.1)) * 5) &&
      !l.page
    )
      l.setSeconds(t);
    bus.current!.position.set(b.x, 0, b.z);
    bus.current!.rotation.y = (b.side > 0 ? 0 : Math.PI) + b.angle;
    signal.current!.children.forEach((s, i) => {
      s.children[0].visible = green(0, (Math.floor(i / 2) + 3) * -105, t);
      s.children[1].visible = !s.children[0].visible;
    });
    const batch = people.current!;
    let count = 0;
    const put = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: string,
      angle = 0,
    ) => {
      o.position.set(x, y, z);
      o.rotation.x = angle;
      o.scale.set(w, h, d);
      o.updateMatrix();
      batch.setMatrixAt(count, o.matrix);
      batch.setColorAt(count++, color.set(c));
    };
    for (const [i, s] of stops.entries()) {
      const range = distance(s, pose ?? stops[0]);
      if (range > 390) continue;
      for (
        let j = 0;
        j < (range > 165 ? 4 : night ? (i === 5 ? 18 : 5) : 12);
        j++
      ) {
        const id=i*32+j;
        const lane=(z:number)=>s.x+(j%2 ? 2.25+5*Math.max(0,1-Math.abs(z-s.z)/14):i<2?-28:-24)+(j%3)*.65;
        let walker=paths.current.get(id);
        if(!walker){
          const z=s.z+8+Math.sin(j*13.4+i)*24;
          if(space.block(lane(z),z,.4)>.3)continue;
          walker={x:lane(z),z,dir:j%3?1:-1,pause:0};
          paths.current.set(id,walker);
        }
        const tick=l.page?0:Math.min(.08,dt);
        walker.pause=Math.max(0,walker.pause-tick);
        const nextZ=walker.z+walker.dir*tick*(1+j*.04),nextX=lane(nextZ);
        const traffic=space.traffic.some(p=>Math.hypot(p.x-nextX,p.z-nextZ)<4.6) ||
          (!l.foot&&pose&&Math.hypot(pose.x-nextX,pose.z-nextZ)<5.5);
        if(!walker.pause && !traffic){
          if(Math.abs(nextZ-s.z-8)>24||space.block(nextX,nextZ,.46)>.3){
            walker.dir*=-1;
            walker.pause=.65+j*.08;
          }else{walker.x=nextX;walker.z=nextZ}
        }
        const {x,z}=walker;
        const step=traffic||walker.pause?0:Math.sin(t*6+j)*.45*walker.dir;
        const rainNow = rainfall.value;
        put(x, 1.14, z, 0.54, 0.8, 0.42, coats[(j + i) % 6]);
        put(x, 1.77, z, 0.44, 0.49, 0.43, j % 2 ? "#ba7553" : "#eeaf83");
        put(x, 2, z, 0.48, 0.18, 0.47, ink);
        for (const side of [-1, 1]) {
          put(
            x + 0.14 * side,
            0.43,
            z + side * step * 0.33,
            0.21,
            0.84,
            0.22,
            ink,
            step * side,
          );
          put(
            x + 0.34 * side,
            1.08,
            z - side * step * 0.31,
            0.15,
            0.66,
            0.19,
            coats[(j + i) % 6],
            rainNow > 0.12 && side === 1 ? -0.9 : -step * side,
          );
        }
        if (rainNow > 0.12 && (j + i) % 3 !== 0) {
          const uCols = ["#c94638", "#2c7a7b", "#e6a825", "#3b5998", "#7c3aed"];
          put(x + 0.25, 1.92, z, 0.05, 1.1, 0.05, "#262c34");
          put(x + 0.25, 2.48, z, 1.25, 0.2, 1.25, uCols[(j + i) % uCols.length]!);
        }
      }
    }
    batch.count = count;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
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
        <Destination />
        <mesh geometry={geometry} castShadow>
          <meshStandardMaterial vertexColors />
        </mesh>
      </group>
      <group ref={signal}>
        {[3, 4, 5, 6, 7, 8].flatMap((n) =>
          [-1, 1].map((side) => (
            <group
              key={n * side}
              position={[10 * side, 0, -105 * n + 15 * side]}
            >
              {["#19ffad", "#ff302c"].map((c, i) => (
                <mesh key={c} position={[0, i ? 7.5 : 6.1, 0]}>
                  <boxGeometry args={[0.64, 0.58, 1.05]} />
                  <meshBasicMaterial color={c} />
                </mesh>
              ))}
            </group>
          )),
        )}
      </group>
      <instancedMesh
        ref={people}
        args={[undefined, undefined, 1300]}
        frustumCulled={false}
        castShadow
      >
        <boxGeometry />
        <meshStandardMaterial />
      </instancedMesh>
    </>
  );
}
