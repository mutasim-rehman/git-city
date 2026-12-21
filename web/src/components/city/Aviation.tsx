"use client";
import {inputCode} from "@/game/input/bindings";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import {rotorWash,windStrength} from "./Surfaces";
import {
  tick,
  distance,
  type Ship,
  type Space,
  type Pad,
} from "@/game/airspace";
import {
  sample,
  useLook,
  settings,
  saveLook,
  typing,
  release,
} from "@/game/input/FreeLook";
import { Airframe, Blades } from "./Kestrel";

function rotorAudio() {
  if (!window.AudioContext) return;
  const ctx = new AudioContext(),
    out = ctx.createGain(),
    pulse = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  const tone = (
    type: OscillatorType,
    level: number,
    node: AudioNode | AudioParam,
  ) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = type;
    gain.gain.value = level;
    osc.connect(gain);
    if (node instanceof AudioParam) gain.connect(node);
    else gain.connect(node);
    osc.start();
    return osc.frequency;
  };
  pulse.gain.value = 0.56;
  pulse.connect(out);
  const beat = tone("sine", 0.43, pulse.gain),
    engine = tone("triangle", 0.12, pulse),
    whine = tone("sine", 0.014, out);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const air = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter();
  air.buffer = noise;
  air.loop = true;
  air.connect(filter);
  filter.connect(pulse);
  air.start();
  const wake = () => {
    if (ctx.state === "suspended") void ctx.resume();
  };
  window.addEventListener("keydown", wake);
  window.addEventListener("pointerdown", wake);
  return {
    update(s: Ship, volume: number) {
      const set = (v: AudioParam, n: number) =>
        v.setTargetAtTime(n, ctx.currentTime, 0.08);
      set(beat, 19 * s.rpm + .005*s.damage*Math.sin(s.elapsed*23));
      set(engine, 46 * s.rpm + Math.abs(s.vy) * 0.18);
      set(whine, 220 + 310 * s.rpm);
      set(filter.frequency, 210 + s.speed * 12 + s.rpm * 120);
      set(out.gain, s.rpm * volume);
    },
    close() {
      window.removeEventListener("keydown", wake);
      window.removeEventListener("pointerdown", wake);
      void ctx.close();
    },
  };
}
export const views = ["Chase", "Cockpit", "Cinema"];
export function Helicopter({
  s,
  space,
  active,
  view,
  light,
  goal,
  pose,
  clean,
  muted,
}: {
  s: Ship;
  space: Space;
  active: boolean;
  view: number;
  light: boolean;
  goal: Pad | null;
  pose: (s: Ship) => void;
  clean: boolean;
  muted: boolean;
}) {
  const marker = useRef<T.Mesh>(null);
  const body = useRef<T.Group>(null),
    rotor = useRef<T.Group>(null),
    tail = useRef<T.Group>(null),
    wash = useRef<T.Group>(null);
  const keys = useRef(new Set<string>()),
    look = useLook(active),
    orbit = useRef(0),
    heading = useRef(s.yaw),
    shoulder = useRef(0.31);
  const audio = useRef<ReturnType<typeof rotorAudio>>(undefined);
  const spot = useMemo(() => new T.Object3D(), []);
  const focus = useMemo(() => new T.Vector3(), []);
  const lens = useMemo(() => new T.Vector3(), []);
  const search=useRef<T.SpotLight>(null);
  const strobe=useRef<T.MeshBasicMaterial>(null);
  const beam=useMemo(()=>new T.Mesh(
    new T.CylinderGeometry(.12,32,175,32,1,true),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying float transmission;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float chord=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));
          transmission=pow(uv.y,2.)*smoothstep(.0,.13,uv.y)*chord;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`varying float transmission;
        void main(){gl_FragColor=vec4(.64,.82,1.,.062*transmission);}`
    })
  ),[]);
  useEffect(()=>()=>{beam.geometry.dispose();beam.material.dispose()},[beam]);
  useEffect(() => {
    audio.current = rotorAudio();
    return () => audio.current?.close();
  }, []);
  useEffect(() => {
    const a = look.current;
    Object.assign(a, { y: 0, x: 0, yaw: 0, pitch: 0 });
    orbit.current = 0;
  }, [view, look]);
  useEffect(() => {
    if (!active) return;
    const held = keys.current;
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "Space") e.preventDefault();
      held.add(inputCode(e));
    };
    const up = (e: KeyboardEvent) => held.delete(inputCode(e));
    const clear = () => {
      held.clear();
      s.assist = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("pointerlockchange", clear);
    return () => {
      clear();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      document.removeEventListener("pointerlockchange", clear);
    };
  }, [active, s]);
  const bank=useRef(0);
  useEffect(()=>()=>{space.motion.wash.power=0;rotorWash.value.z=0},[space]);
  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(0.1, delta),
      time = clock.elapsedTime;
    if(active){
      bank.current+=dt;
      while(bank.current>=1/90){
        tick(s,keys.current,space,1/90,goal,windStrength.value);
        bank.current-=1/90;
      }
    }
    const power=s.rpm>.6?Math.max(0,1-s.agl/16)*s.rpm:0;
    const wake=space.motion.wash;
    wake.x=s.x;wake.z=s.z;wake.power=power;
    rotorWash.value.set(s.x,s.z,power);
    audio.current?.update(
      s,
      !active || muted || !document.hasFocus() ? 0 : view === 1 ? 0.27 : 0.52,
    );
    pose(s);
    if (marker.current && goal) marker.current.visible = distance(goal, s) > 32;
    if(search.current){
      // Limit bloom on the apron while preserving the footprint at altitude.
      const range=Math.max(2,s.agl+1.2);
      search.current.intensity=T.MathUtils.damp(search.current.intensity,Math.min(58000,range*range*8.5),9,dt);
      beam.visible=range>3;
    }
    if(strobe.current)strobe.current.color.setScalar(time%1.36<.085?5:.12);
    const frame = body.current!;
    frame.position.set(s.x, s.y, s.z);
    frame.rotation.set(s.pitch, s.yaw, s.roll, "YXZ");
    rotor.current!.rotation.y += dt * s.rpm * 29;
    tail.current!.rotation.x += dt * s.rpm * 72;
    const dust = wash.current!;
    dust.visible = s.agl < 15 && s.rpm > 0.6;
    dust.position.set(s.x, s.y - s.agl + 0.2, s.z);
    dust.rotation.y = time * 2;
    dust.scale.setScalar(Math.max(0.01, (1 - s.agl / 15) * s.rpm));
    const a = sample(look.current, dt, view === 0 && s.speed > 4);
    const cam = camera as T.PerspectiveCamera;
    cam.fov = T.MathUtils.damp(
      cam.fov,
      view === 1 ? 76 : view === 2 ? 43 : 54 + s.speed * 0.11,
      6,
      dt,
    );
    cam.updateProjectionMatrix();
    frame.visible = true;
    if (view === 1) {
      camera.position
        .set(0.37, 2.51, -1.31)
        .applyQuaternion(frame.quaternion)
        .add(frame.position);
      camera.quaternion
        .copy(frame.quaternion)
        .multiply(
          new T.Quaternion().setFromEuler(
            new T.Euler(-a.pitch - 0.085, a.yaw, 0, "YXZ"),
          ),
        );
      return;
    }
    if (view === 2 && performance.now() - a.last > 3200)
      orbit.current += dt * 0.13;
    heading.current = T.MathUtils.damp(heading.current, s.yaw, 8, dt);
    shoulder.current = T.MathUtils.damp(
      shoulder.current,
      s.speed < 2 ? 0.31 : 0,
      1.7,
      dt,
    );
    const yaw =
        heading.current +
        a.yaw +
        (view === 2 ? orbit.current + 1.12 : shoulder.current),
      angle = T.MathUtils.clamp(
        (view === 2 ? 0.23 : 0.29) + a.pitch,
        -1.32,
        1.49,
      );
    const radius = (view === 2 ? 49 : 21) * a.zoom;
    focus.set(s.x, s.y + 2.55, s.z);
    lens.set(
      s.x + Math.sin(yaw) * radius * Math.cos(angle),
      Math.max(s.y - s.agl + 1, focus.y + Math.sin(angle) * radius),
      s.z + Math.cos(yaw) * radius * Math.cos(angle),
    );
    space.clip(lens, focus, space.traffic);
    frame.visible = lens.distanceTo(focus) > 4.5;
    if (frame.visible) {
      const tailPoint = new T.Vector3(0, 3.3, 7.2)
        .applyQuaternion(frame.quaternion)
        .add(frame.position);
      if (tailPoint.distanceTo(lens) < 2.2) frame.visible = false;
    }
    camera.position.copy(lens);
    camera.lookAt(focus);
  });
  return (
    <>
      <group ref={body}>
        <Airframe cockpit={view === 1} />
        <mesh position={[0,3.91,8.1]}>
          <sphereGeometry args={[.135,8,6]}/>
          <meshBasicMaterial ref={strobe} toneMapped={false}/>
        </mesh>
        <group visible={view !== 1}>
          <group ref={rotor} position={[0, 4.15, 0]}>
            <Blades />
            <mesh rotation-x={-Math.PI / 2}>
              <ringGeometry args={[0.8, 7.16, 64]} />
              <meshBasicMaterial
                side={T.DoubleSide}
                color="#192839"
                transparent
                opacity={0.09}
                depthWrite={false}
              />
            </mesh>
          </group>
          <group ref={tail} position={[-0.48, 3.36, 8.1]} scale={0.16}>
            <group rotation-z={Math.PI / 2}>
              <Blades />
            </group>
          </group>
        </group>
        {light && (
          <group position={[0, 0.91, -2.7]} rotation-x={0.48}>
            <spotLight
              color="#d8f7ff"
              ref={search} intensity={0} decay={2} castShadow shadow-mapSize-width={512} shadow-mapSize-height={512} shadow-camera-near={.35} shadow-bias={-.00025} shadow-normalBias={.08}
              angle={0.182}
              distance={205}
              penumbra={0.81}
              target={spot}
            />
            <primitive object={spot} position={[0, -1, 0]} />
            <primitive object={beam} position={[0, -87.5, 0]} />
          </group>
        )}
      </group>
      <group ref={wash}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation-x={-Math.PI / 2} rotation-z={i * 2.1}>
            <ringGeometry args={[5 + i, 5.23 + i, 32, 1, i, 1.84]} />
            <meshBasicMaterial
              transparent
              opacity={0.32}
              color="#e4f6ff"
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      {!clean && goal && (
        <mesh ref={marker} position={[goal.x, goal.y + 26, goal.z]}>
          <cylinderGeometry args={[0.32, 1.55, 52, 8]} />
          <meshBasicMaterial
            color="#72ffe7"
            transparent
            opacity={0.52}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  );
}
export function LookPanel({
  open,
  toggle,
}: {
  open: boolean;
  toggle: () => void;
}) {
  return (
    <div className="relative">
      <button className="rounded bg-slate-950/90 px-3 py-2" onClick={toggle}>
        Mouse
      </button>
      {open && (
        <section className="absolute top-10 right-0 grid w-56 gap-4 rounded-lg bg-slate-950/95 p-4 text-white">
          <label>
            Sensitivity
            <input
              className="block w-full"
              type="range"
              min=".25"
              max="2.5"
              step=".05"
              defaultValue={settings.sensitivity}
              onChange={(e) => {
                settings.sensitivity = Number(e.target.value);
                saveLook();
              }}
            />
          </label>
          <label>
            <input
              type="checkbox"
              defaultChecked={settings.invert}
              onChange={(e) => {
                settings.invert = e.target.checked;
                saveLook();
              }}
            />{" "}
            Invert vertical
          </label>
          <label>
            <input
              type="checkbox"
              defaultChecked={settings.recenter}
              onChange={(e) => {
                settings.recenter = e.target.checked;
                saveLook();
              }}
            />{" "}
            Auto-center in motion
          </label>
          Click the scene to look around. Escape frees your cursor.
          <button className="rounded bg-slate-700 p-2" onClick={toggle}>
            Done
          </button>
        </section>
      )}
    </div>
  );
}
export function useAviationKeys(
  enabled: boolean,
  handle: (code: string) => void,
) {
  useEffect(() => {
    if (!enabled) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || typing(e)) return;
      handle(inputCode(e));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [enabled, handle]);
}
export function Panel({
  s,
  space,
  view,
  goal,
  handle,
  muted,
  light,
  select,
}: {
  s: Ship;
  space: Space;
  view: number;
  goal: Pad | null;
  handle: (key: string) => void;
  muted: boolean;
  light: boolean;
  select: (i: number) => void;
}) {
  const [list, setList] = useState(false);
  const near = space.pads.find(
    (p) => distance(p, s) < 10 && Math.abs(s.y - p.y) < 2,
  );
  const course = goal ? Math.atan2(goal.x - s.x, s.z - goal.z) + s.yaw : 0;
  const action = (code: string) => () => handle(code);
  const btn = "rounded bg-slate-900/90 px-3 py-2 hover:bg-slate-700";
  return (
    <>
      {view === 1 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="none"
            width="100%"
            height="100%"
          >
            <path
              d="M0 0H1000V25Q500 0 0 25ZM0 80L95 520H125L14 0H0ZM1000 80L905 520H875L986 0H1000ZM0 600V535L291 510L349 462H651L709 510L1000 535V600"
              fill="#102131"
              stroke="#41596b"
              strokeWidth="5"
            />
            <path
              d="M429 308h52l19 11 19-11h52"
              stroke="#b7ffe8"
              strokeWidth="2"
              fill="none"
            />
            <g fontFamily="monospace" fill="#adebcf" fontSize="13" textAnchor="middle"><text x="500" y="55">{String(Math.round((360-s.yaw*180/Math.PI%360)%360)).padStart(3,"0")}°</text><text x="500" y="81">{Math.round(s.agl)} m AGL</text></g>
            <g transform={"translate(500 522) rotate(" + -s.roll * 57.3 + ")"}>
              <circle r="44" fill="#558ca1" stroke="#060f19" strokeWidth="6" />
              <path d="M-41 0a41 41 0 0 0 82 0Z" fill="#ad6942" />
              <path d="M-41 0H41M-14 -10H14M-14 10H14" stroke="white" />
            </g>
            <g
              fill="#81ffe2"
              fontFamily="monospace"
              fontSize="18"
              textAnchor="middle"
            >
              <text x="395" y="529">
                {Math.round(s.speed * 1.944)} KT
              </text>
              <text x="605" y="529">
                {Math.round(s.y + 7)} M
              </text>
            </g>
          </svg>
        </div>
      )}
      <section className="absolute top-3 left-3 z-30 rounded-xl border border-white/15 bg-slate-950/90 p-3 text-xs text-white">
        <div className="font-mono text-[10px] tracking-[.19em] text-amber-200">
          KESTREL　 /　{views[view].toUpperCase()}
        </div>
        <div className="my-1 text-base font-bold">
          {near && s.landed ? near.name : s.status}{s.damage>1?" · Rotor "+Math.round(100-s.damage)+"%":""}
        </div>
        <div className="font-mono text-teal-200">
          {Math.round(s.speed)} m/s　{Math.round(s.agl)} m AGL　
          {Math.round(s.y + 7)} m ASL
        </div>
        <button
          className="mt-2 flex items-center gap-2"
          onClick={() => {
            release();
            setList(!list);
          }}
        >
          <b style={{ transform: "rotate(" + course + "rad)" }}>↑</b>
          {goal
            ? goal.name + " · " + Math.round(distance(goal, s)) + " m"
            : "Landing sites"}
          　▾
        </button>
        {goal && (
          <div className="mt-1 text-amber-200">
            {Math.round(goal.y + 7)} m ASL　
            {goal.base===0?(goal.name.startsWith("@")?"Developer rooftop":"Land nearby")
              : distance(goal, s) <= 85 && !s.landed
                ? "L · Assist landing"
                : "G · Next pad"}
          </div>
        )}
        {list && (
          <div className="mt-2 grid max-h-[35vh] overflow-auto">
            {space.pads.map((p, i) => (
              <button
                key={p.name}
                className={btn}
                onClick={() => {
                  select(i);
                  setList(false);
                }}
              >
                {p.name} · {Math.round(distance(s, p))} m
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="absolute bottom-4 right-4 z-30 text-right text-xs text-white">
        <div className="mb-2 inline-flex gap-1">
          <button className={btn} onClick={action("KeyV")}>
            V · {views[view]}
          </button>
          <button className={btn} onClick={action("KeyB")}>
            {light ? "Light on" : "Light off"} · B
          </button>
          <button className={btn} onClick={action("KeyU")}>
            {muted ? "Unmute" : "Mute"} rotor
          </button>
        </div>
        <div className="rounded-lg bg-slate-950/90 px-3 py-2 leading-5">
          <b className="text-amber-200">W ↑　S ↓</b>　Arrows / Num 8 5 4 6 bank　A D
          turn
          <br />X hover　G site　C hide HUD　Esc cursor
        </div>
      </section>
    </>
  );
}
