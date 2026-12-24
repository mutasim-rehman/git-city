"use client";
import { InkLamp } from "@/ink/Lamp";
import {inputCode} from "@/game/input/bindings";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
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
import { KestrelCockpit, readHands, type Hands } from "@/game/content/KestrelCockpit";
import { SignalSmoke, Wash } from "@/game/content/KestrelAir";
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
      set(beat, 19 * s.rpm);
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
  const body = useRef<T.Group>(null),
    rotor = useRef<T.Group>(null),
    hands = useRef<Hands>({ ahead: 0, side: 0, lift: 0, turn: 0 });
  const keys = useRef(new Set<string>()),
    look = useLook(active),
    orbit = useRef(0),
    heading = useRef(s.yaw),
    shoulder = useRef(0.31);
  const audio = useRef<ReturnType<typeof rotorAudio>>(undefined);
  const focus = useMemo(() => new T.Vector3(), []);
  const lens = useMemo(() => new T.Vector3(), []);
  // Flying moves the camera's near plane. The car and the driver's seat need their own back.
  const eye = useThree((three) => three.camera) as T.PerspectiveCamera;
  useEffect(() => {
    const near = eye.near;
    return () => {
      eye.near = near;
      eye.updateProjectionMatrix();
    };
  }, [eye]);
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
  useFrame(({ camera }, delta) => {
    const dt = Math.min(0.1, delta);
    if (active)
      for (let left = dt; left > 0; left -= 1 / 90)
        tick(s, keys.current, space, Math.min(left, 1 / 90), goal);
    audio.current?.update(
      s,
      !active || muted || !document.hasFocus() ? 0 : view === 1 ? 0.27 : 0.52,
    );
    pose(s);
    readHands(keys.current, hands.current);
    const frame = body.current!;
    frame.position.set(s.x, s.y, s.z);
    frame.rotation.set(s.pitch, s.yaw, s.roll, "YXZ");
    rotor.current!.rotation.y += dt * s.rpm * 29;
    const a = sample(look.current, dt, view === 0 && s.speed > 4);
    const cam = camera as T.PerspectiveCamera;
    cam.fov = T.MathUtils.damp(
      cam.fov,
      view === 1 ? 76 : view === 2 ? 43 : 54 + s.speed * 0.11,
      6,
      dt,
    );
    // The dials are an arm's length away. From outside nothing comes that close.
    cam.near = view === 1 ? 0.25 : 2;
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
        <Airframe cockpit={view === 1} ship={s} light={light} />
        {view === 1 && <KestrelCockpit s={s} hands={hands} />}
        <group ref={rotor} position={[0, 4.15, 0]}>
          <Blades inside={view === 1} />
        </group>
        {light && (
          <group position={[0, 0.91, -2.7]} rotation-x={0.48}>
            <InkLamp slot={0} color="#d8f0ff" reach={230} power={4} to={[0, -1, 0]} spread={0.2} />
          </group>
        )}
      </group>
      <Wash s={s} />
      {!clean && goal && <SignalSmoke x={goal.x} y={goal.y} z={goal.z} shown={() => distance(goal, s) > 32} />}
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
      <button className="pp-btn small" onClick={toggle}>
        Mouse
      </button>
      {open && (
        <section className="pp mouse-panel">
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
            Flip up and down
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
            Look ahead again when moving
          </label>
          <small>Click the scene to look around. Escape frees your cursor.</small>
          <button className="pp-btn small" onClick={toggle}>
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
  const btn = "pp-btn small";
  return (
    <>
      <section className="pp flight">
        <span className="pp-tag">Kestrel helicopter</span>
        <h2>{near && s.landed ? near.name : s.status}</h2>
        <ul className="gr-facts">
          <li><b>{Math.round(s.speed * 3.6)}</b> km/h</li>
          <li><b>{Math.round(s.agl)}</b> m above ground</li>
        </ul>
        <button
          className="pp-btn small"
          onClick={() => {
            release();
            setList(!list);
          }}
        >
          <b style={{ display: "inline-block", marginRight: 7, transform: "rotate(" + course + "rad)" }}>↑</b>
          {goal
            ? goal.name + ", " + Math.round(distance(goal, s)) + " m"
            : "Pick a landing site"}
        </button>
        {goal && (
          <small>
            {goal.base===0?(goal.name.startsWith("@")?"A developer’s rooftop":"Land nearby")
              : distance(goal, s) <= 85 && !s.landed
                ? <><kbd>L</kbd> Land for me</>
                : <><kbd>G</kbd> Next landing site</>}
          </small>
        )}
        {list && (
          <div className="flight-list">
            {space.pads.map((p, i) => (
              <button
                key={p.name}
                onClick={() => {
                  select(i);
                  setList(false);
                }}
              >
                {p.name} <small>{Math.round(distance(s, p))} m</small>
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="flight-keys">
        <div>
          <button className={btn} onClick={action("KeyV")}>
            View: {views[view]} (V)
          </button>
          <button className={btn} onClick={action("KeyB")}>
            {light ? "Light on" : "Light off"} (B)
          </button>
          <button className={btn} onClick={action("KeyU")}>
            {muted ? "Sound off" : "Sound on"} (U)
          </button>
        </div>
        <p className="pp">
          <kbd>W</kbd> up <kbd>S</kbd> down <kbd>A</kbd> <kbd>D</kbd> turn <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> move <kbd>X</kbd> hover <kbd>C</kbd> hide this
        </p>
      </section>
    </>
  );
}
