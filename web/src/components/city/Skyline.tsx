"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {useLook,sample as sampleLook} from "@/game/input/FreeLook";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import {
  advance,
  newRun,
  step,
  type Course,
  type RecordRun,
} from "@/game/skyline";
import { MantaFlight } from "./Manta";
import { basant } from "@/ink/basant";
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
  const show = useMemo(() => basant(c), [c]);
  useEffect(() => () => show.dispose(), [show]);
  const aim = useRef<T.Group>(null);
  const point = useMemo(() => new T.Vector3(), []);
  useFrame(({ camera }, delta) => {
    const cam = camera as T.PerspectiveCamera;
    const finished=r.done;
    tick(f, delta);
    if(!finished&&r.done&&r.hits>=6)onDelivery();
    show.update(r, f.best, f.pause ? 0 : Math.min(0.1, delta));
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
      <primitive object={show.group} />
      <MantaFlight run={r} />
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
        <span>Basant &nbsp; / &nbsp; {c.target.city}</span>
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
              Aim the dot through each hoop　·　Center hits give more speed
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
        <section className={r.done ? "landed" : undefined}>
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
            {r.hits} {r.hits === 1 ? "gate" : "gates"}　·　{r.perfect}{" "}
            {r.perfect === 1 ? "bullseye" : "bullseyes"}　·　{time.toFixed(2)} s
          </p>
          <p>
            {saved
              ? "New local record"
              : best
                ? "Best " + best.time.toFixed(2) + " s"
                : r.done
                  ? "Record unavailable"
                  : "Fly through the hoops for a boost."}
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
