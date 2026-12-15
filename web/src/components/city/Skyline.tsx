"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {useLook,sample as sampleLook} from "@/game/input/FreeLook";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import {
  advance,
  gateRadius,
  newRun,
  step,
  type Course,
  type RecordRun,
  type Run,
} from "@/game/skyline";
import { MantaFlight } from "./Manta";
import { Kite } from "./Festival";
import "./skyline.css";

function read(key: string): RecordRun | null {
  try {
    const item = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      item &&
      Number.isFinite(item.time) &&
      Array.isArray(item.samples) &&
      item.samples.every(
        (s: unknown) =>
          Array.isArray(s) && s.length === 4 && s.every(Number.isFinite),
      )
    )
      return item;
  } catch {}
  return null;
}
function note(audio: AudioContext | null, n: number) {
  if (!audio) return;
  const osc = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  osc.frequency.value =
    n < 0 ? 155 : [392, 440, 523, 587, 659, 784, 880][n % 7];
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(0.09, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(t + 0.68);
}
export function session(course: Course) {
  const best = read(course.key);
  let audio: AudioContext | null = null;
  try {
    audio = new AudioContext();
    void audio.resume();
    note(audio, 0);
  } catch {}
  return {
    course,
    best,
    audio,
    run: newRun(),
    keys: new Set<string>(),
    saved: false,
    pause: false,
    clock: 0,
    setPaused(paused: boolean) {
      this.pause = paused;
    },
    snapshot() {
      return { r: { ...this.run }, pause: this.pause, saved: this.saved };
    },
  };
}
type Flight = ReturnType<typeof session>;

// Twin ribbons follow the actual path through the wind instead of rotating with the sail.
function Streamers({ run }: { run: Run }) {
  const trail = useMemo(() => {
    const g = new T.BufferGeometry(),
      idx: number[] = [];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 23; i++) {
        const a = j * 48 + i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    g.setIndex(idx);
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(288), 3));
    return g;
  }, []);
  useFrame(() => {
    const attr = trail.getAttribute("position");
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 24; i++) {
        const s = run.samples[run.samples.length - 1 - Math.floor(i / 6)];
        const side = j ? 1 : -1;
        const x =
          (s?.[1] ?? run.x) +
          side * (0.35 + i * 0.048) +
          0.22 * Math.sin(i * 0.62 - run.ticks * 0.16);
        const y =
          (s?.[2] ?? run.y) -
          2.9 -
          i * 0.095 +
          0.17 * Math.sin(i * 0.54 - run.ticks * 0.17 + j);
        const z = 1.25 - run.d + i * 0.67;
        const w = 0.21 * (1 - i / 25);
        attr.setXYZ(j * 48 + i * 2, x - w, y - w, z);
        attr.setXYZ(j * 48 + i * 2 + 1, x + w, y + w, z);
      }
    attr.needsUpdate = true;
  });
  return (
    <mesh geometry={trail} frustumCulled={false}>
      <meshBasicMaterial
        side={T.DoubleSide}
        color="#ffbf39"
        toneMapped={false}
      />
    </mesh>
  );
}

function tick(f: Flight, delta: number) {
  const { course: c, run: r } = f;
  if (!f.pause && !r.done) {
    f.clock += Math.min(0.1, delta);
    const key = (a: string, b: string) =>
      Number(f.keys.has(a) || f.keys.has(b));
    const h = key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
      v = key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown");
    while (f.clock >= step && !r.done) {
      const prev = r.next;
      advance(r, c, h, v);
      f.clock -= step;
      if (prev !== r.next) note(f.audio, r.combo ? r.combo : -1);
      if (r.done) {
        const time = r.ticks * step;
        if (!f.best || time < f.best.time) {
          try {
            localStorage.setItem(
              c.key,
              JSON.stringify({ time, samples: r.samples }),
            );
            f.saved = true;
          } catch {}
        }
        note(f.audio, 6);
      }
    }
  }
}

export function FlightScene({ flight: f,onDelivery }: { flight: Flight;onDelivery:()=>void }) {
  const look=useLook(!f.pause&&!f.run.done);
  const { course: c, run: r } = f;
  const kite = useRef<T.Group>(null),
    ghost = useRef<T.Group>(null),
    rings = useRef<T.Group>(null);
  const aim = useRef<T.Group>(null);
  const point = useMemo(() => new T.Vector3(), []);
  useFrame(({ camera }, delta) => {
    const cam = camera as T.PerspectiveCamera;
    const finished=r.done;
    tick(f, delta);
    if(!finished&&r.done&&r.hits>=6)onDelivery();
    kite.current!.position.set(r.x, r.y, -r.d);
    kite.current!.rotation.set(
      -0.37 + r.vy * 0.008,
      -r.vx * 0.008,
      -r.vx * 0.015,
    );
    const sample = f.best?.samples[Math.floor(r.ticks / 4)];
    ghost.current!.visible = !!sample && Math.abs(sample[0] - r.d) > 2;
    if (sample) {
      ghost.current!.position.set(sample[1], sample[2], -sample[0]);
      ghost.current!.rotation.set(-0.37, 0, -sample[3] * 0.015);
    }
    rings.current!.children.forEach((gate, i) => {
      gate.visible = i >= r.next && i < r.next + 4;
      gate.children[1].visible = i === r.next;
      gate.children[2].visible = i === r.next;
      gate.rotation.z = r.ticks * 0.008 * (i % 2 ? 1 : -1);
    });
    const active = c.gates[r.next];
    aim.current!.visible = !!active;
    if (active) {
      aim.current!.position.set(r.x, r.y, -active.d + 0.1);
      aim.current!.scale.setScalar((active.d - r.d + 27) * 0.009);
    }
    const place = (x: number, y: number, z: number) =>
      point.set(
        c.x + Math.cos(c.yaw) * x + Math.sin(c.yaw) * z,
        c.altitude+y,
        c.z - Math.sin(c.yaw) * x + Math.cos(c.yaw) * z,
      );
    cam.position.copy(place(r.x, r.y + 7, 27 - r.d));
    cam.lookAt(place(r.x, r.y - 5, -r.d - 85));
    const a=sampleLook(look.current,delta,true);
    cam.rotateY(a.yaw);
    cam.rotateX(-a.pitch);
    cam.rotateZ(-r.vx * 0.0018);
    cam.fov = 58 + r.boost * 0.25;
    cam.updateProjectionMatrix();
  });
  return (
    <group position={[c.x, c.altitude, c.z]} rotation={[0, c.yaw, 0]}>
      <group ref={kite}>
        <Kite />
      </group>
      <Streamers run={r} />
      <MantaFlight run={r} />
      <group ref={ghost}>
        <Kite ghost />
      </group>
      <group ref={aim}>
        <mesh>
          <ringGeometry args={[0.68, 1.1, 20]} />
          <meshBasicMaterial
            color="#271837"
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
        <mesh renderOrder={1}>
          <circleGeometry args={[0.68, 20]} />
          <meshBasicMaterial
            color="#fcfcef"
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      <group ref={rings}>
        {c.gates.map((g, i) => (
          <group key={i} position={[g.x, g.y, -g.d]}>
            <mesh>
              <torusGeometry args={[gateRadius, 0.75, 6, 48]} />
              <meshBasicMaterial color="#ff7641" toneMapped={false} />
            </mesh>
            <mesh>
              <torusGeometry args={[gateRadius - 1, 0.42, 6, 48]} />
              <meshBasicMaterial color="#fff6ac" toneMapped={false} />
            </mesh>
            <mesh>
              <ringGeometry args={[4.55, 5, 6]} />
              <meshBasicMaterial
                color="#fffdea"
                toneMapped={false}
                side={T.DoubleSide}
              />
            </mesh>
            {Array.from({ length: 8 }, (_, j) => (
              <mesh
                key={j}
                rotation={[0, 0, (j * Math.PI) / 4]}
                position={[
                  Math.sin((-j * Math.PI) / 4) * 15.9,
                  Math.cos((j * Math.PI) / 4) * 15.9,
                  0,
                ]}
              >
                <coneGeometry args={[1.35, 4, 4]} />
                <meshBasicMaterial
                  color={j % 2 ? "#ff2757" : "#ffcd50"}
                  toneMapped={false}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <mesh position={[0, -c.altitude/2, -c.distance]}>
        <cylinderGeometry args={[2, 6, c.altitude, 12, 1, true]} />
        <meshBasicMaterial color="#ffec76" transparent opacity={0.52} />
      </mesh>
    </group>
  );
}

export function FlightHUD({eligible,
  flight: f,
  exit,
  retry,
  open,
}: {
  flight: Flight;
  eligible:boolean;
  exit: () => void;
  retry: () => void;
  open: () => void;
}) {
  const [{ r, pause, saved }, refresh] = useState(() => f.snapshot());
  useEffect(() => {
    const timer = setInterval(() => refresh(f.snapshot()), 65);
    const down = (e: KeyboardEvent) => {
      if (
        ![
          "Escape",
          "Space",
          "KeyR",
          "KeyW",
          "KeyA",
          "KeyS",
          "KeyD",
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
        ].includes(e.code)
      )
        return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === "Escape") exit();
      if (e.code === "KeyR") retry();
      if (e.code === "Space") f.setPaused(!f.pause);
      f.keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => f.keys.delete(e.code);
    const blur = () => {
      f.keys.clear();
      f.setPaused(true);
    };
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [exit, retry, f]);
  const { course: c, best } = f;
  const time = r.ticks * step;
  const gate = c.gates[r.next];
  const delta = best?.samples[Math.floor(r.ticks / 4)];
  return (
    <div className="wind">
      <header>
        <span>BASANT &nbsp; / &nbsp; {c.target.city}</span>
        <b>{time.toFixed(2)} s</b>
        {r.hits} / {c.gates.length} gates
      </header>
      <div className="windTrack">
        <div style={{ width: (100 * r.d) / c.distance + "%" }} />
      </div>
      <button className="windExit" onClick={exit}>
        Esc · Car
      </button>
      {!r.done && (
        <>
          <div className="gust">
            {r.flash > 0 ? (
              <strong style={{ color: r.combo ? "#fff7b3" : "white" }}>
                {r.call} {r.combo > 1 ? " × " + r.combo : ""}
              </strong>
            ) : gate ? (
              (gate.x - r.x > 12 ? "→ " : gate.x - r.x < -12 ? "← " : "") +
              (gate.y - r.y > 10 ? "↑ " : gate.y - r.y < -10 ? "↓ " : "") +
              Math.ceil(gate.d - r.d) +
              " m"
            ) : (
              "@" + c.target.username
            )}
          </div>
          {time < 4 && (
            <div className="windHelp">
              Aim the dot through each ring　·　Center hits give more speed
            </div>
          )}
          <footer>
            <b>A D</b> Bank　<b>W S</b> Rise / dive　<b>Space</b> Pause　
            <b>R</b> Retry
          </footer>
          <div className="windSpeed">
            {Math.round(54 + r.boost)} m/s{" "}
            {delta && <div>{Math.round(r.d - delta[0])} m vs ghost</div>}
          </div>
        </>
      )}
      {(r.done || pause) && (
        <section>
          <small>
            {c.target.city}　/　{c.custom ? "Rooftop flight" : "Daily flight"}
          </small>
          <h1>
            {r.done
              ? r.hits === 16
                ? "Perfect line"
                : r.hits >= 12
                  ? "Wind rider"
                  : r.hits >= 7
                    ? "High flyer"
                    : "First flight"
              : "Paused"}
          </h1>
          <p>
            {r.hits} gates　·　{r.perfect}{" "}
            {r.perfect === 1 ? "bullseye" : "bullseyes"}　·　{time.toFixed(2)} s
          </p>
          <p>
            {saved
              ? "New local record"
              : best
                ? "Best " + best.time.toFixed(2) + " s"
                : r.done
                  ? "Record unavailable"
                  : "Fly through the gold rings for a boost."}
          </p>
          {r.done ? (
            <><p>{c.target.sectorLabel} · {!eligible?"Connect a neighbouring island first":r.hits>=6?"Signal delivered":"Six gates needed for a signal"}</p><button onClick={open}>Explore @{c.target.username} ↗</button></>
          ) : (
            <button
              onClick={() => {
                f.setPaused(false);
              }}
            >
              Resume
            </button>
          )}
          <button onClick={retry}>Retry</button>
          <button onClick={exit}>Back to car</button>
        </section>
      )}
    </div>
  );
}
