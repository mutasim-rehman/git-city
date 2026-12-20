"use client";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Motor, paints, paintOf } from "@/game/content/Coachwork";
import { profiles } from "@/game/content/vehicleShapes";
import {
  CAR_VARIANTS,
  getGameCarConfig,
  streetTuning,
  type CarVariant,
} from "@/game/content/cars";

const notes = {
  cm1: "A tight turn and a quick getaway. Built for threading the old market lanes.",
  cm3: "Long gears and a wide turning circle. Give it the whole waterfront.",
  cm4: "Room for the night shift. A steady hand through stop-and-go traffic.",
  cm5: "The lightest car in the workshop. Flick it through the hairpins above Azure.",
  cm6: "Tall stance, heavy chassis. Leave room to brake on the descent from Snowcap.",
  cm7: "Chrome fins and a low rumble. Take the coast road at sundown.",
};
const views = ["Exterior", "Wheels", "Cockpit", "Tail"];
function Bay({
  id,
  paint,
  view,
  lights,
  angle,
}: {
  id: CarVariant;
  paint: string;
  view: number;
  lights: boolean;
  angle: React.RefObject<number>;
}) {
  const { gl, scene, size } = useThree();
  const [w, l, h, H, , , , , R] = profiles[id];
  const eye = useMemo(() => new T.Vector3(), []),
    look = useMemo(() => new T.Vector3(0, 1, 0), []),
    aim = useMemo(() => new T.Vector3(), []);
  useLayoutEffect(() => {
    const pm = new T.PMREMGenerator(gl),
      room = new RoomEnvironment(),
      rt = pm.fromScene(room, 0.04);
    scene.environment = rt.texture;
    room.dispose();
    pm.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  }, [gl, scene]);
  useFrame(({ camera, clock }, dt) => {
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const slim = size.width < 740 && size.height > 510,
      theta = angle.current + 0.12 * Math.sin(clock.elapsedTime * 0.28);
    // Keep the camera inside the ring of columns even on tall screens.
    // Widen the field of view when we run out of physical dolly travel.
    const desired = Math.max(16, (slim ? 20 : 27) / camera.aspect);
    const d = Math.min(18.75, desired);
    eye.set(d * Math.sin(theta), 4.25, -d * Math.cos(theta));
    aim.set(0, 1.35, 0);
    if (view === 1) {
      eye.set(w + 4.5, 1.35, -l * 0.86);
      aim.set(w, R, -l * 0.615);
    }
    if (view === 2) {
      eye.set(-0.61, Math.min(H - 0.33, h + 0.76), -0.39);
      aim.set(-0.48, h + 0.35, -1.35);
    }
    if (view === 3) eye.set(-d * 0.53, 3.2, d * 0.85);
    const f = 1 - Math.exp(-dt * 5);
    camera.position.lerp(eye, f);
    look.lerp(aim, f);
    camera.lookAt(look);
    const exterior = T.MathUtils.radToDeg(
      2 * Math.atan((Math.tan(Math.PI / 10) * desired) / d),
    );
    camera.fov = view === 2 ? 80 : view === 1 ? (slim ? 69 : 36) : exterior;
    camera.setViewOffset(
      size.width,
      size.height,
      slim ? 0 : -size.width * 0.146,
      slim ? size.height * 0.19 : 0,
      size.width,
      size.height,
    );
  });
  return (
    <>
      <color attach="background" args={["#102639"]} />
      <fog attach="fog" args={["#132437", 12, 54]} />
      <hemisphereLight args={["#d6edff", "#894835", 1.4]} />
      <directionalLight
        position={[6, 9, -6]}
        intensity={3}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.00025}
      />
      <pointLight color="#ff9460" position={[-5, 4, 3]} intensity={195} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[32, 80]} />
        <meshStandardMaterial
          color="#233342"
          roughness={0.27}
          metalness={0.62}
        />
      </mesh>
      {[6.35, 6.56, 11].map((r) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position-y={0.008}>
          <ringGeometry args={[r, r + 0.038, 128]} />
          <meshBasicMaterial color={r === 6.35 ? "#ffb967" : "#89b9c8"} />
        </mesh>
      ))}
      {Array.from({ length: 32 }, (_, i) => (
        <group key={i} rotation-y={(i * Math.PI) / 16}>
          <mesh position={[0, 6, 22]}>
            <boxGeometry args={[4.32, 12, 0.34]} />
            <meshStandardMaterial
              color={i % 4 ? "#152638" : "#213749"}
              metalness={0.35}
            />
          </mesh>
          <mesh position={[2, 5, 21.5]}>
            <boxGeometry args={[0.27, 13, 0.94]} />
            <meshStandardMaterial color="#162539" />
          </mesh>
          <mesh position={[0, 2.25, 21.5]}>
            <boxGeometry args={[4.24, 0.095, 0.13]} />
            <meshBasicMaterial color="#ffae57" />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0, 6.9, 16]} rotation-x={-0.17}>
              <boxGeometry args={[0.29, 0.14, 13]} />
              <meshBasicMaterial color="#d2f4ff" />
            </mesh>
          )}
          {i % 4 === 0 && (
            <mesh position={[1.8, 3.3, 21]}>
              <boxGeometry args={[0.15, 6.5, 0.18]} />
              <meshBasicMaterial color="#89eaff" />
            </mesh>
          )}
        </group>
      ))}
      <Motor id={id} color={paint} />
      {lights &&
        [-1, 1].map((s) => (
          <group key={s} position={[s * w * 0.635, h - 0.47, -l - 0.18]}>
            <mesh>
              <boxGeometry args={[w * 0.355, 0.22, 0.07]} />
              <meshBasicMaterial color="#fffade" toneMapped={false} />
            </mesh>
            <pointLight
              intensity={12}
              distance={6}
              color="#ffe6b3"
              position-z={-0.6}
            />
          </group>
        ))}
    </>
  );
}
function rev(id: CarVariant) {
  const ctx = new AudioContext(),
    t = ctx.currentTime,
    base = 84000 / streetTuning(id).mass;
  const out = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  filter.frequency.value = 630;
  filter.connect(out).connect(ctx.destination);
  out.gain.value = 0.001;
  out.gain.linearRampToValueAtTime(0.072, t + 0.1);
  out.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
  for (const ratio of [1, 1.014, 2.5]) {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = base * ratio;
    osc.frequency.exponentialRampToValueAtTime(base * ratio * 3.8, t + 0.48);
    osc.frequency.exponentialRampToValueAtTime(base * ratio, t + 1.45);
    osc.connect(filter);
    osc.start();
    osc.stop(t + 1.85);
  }
  setTimeout(() => void ctx.close(), 2050);
}
export function CarShowroom({
  initialCar,
  driver,
  cityLabel,
  onStart,
  back,
}: {
  initialCar: CarVariant;
  driver: string;
  cityLabel: string;
  onStart: (id: CarVariant) => void;
  back: () => void;
}) {
  const [id, choose] = useState(initialCar),
    [paint, dye] = useState(() => paintOf(initialCar)),
    [view, show] = useState(0),
    [lights, light] = useState(true);
  const angle = useRef(0.82),
    drag = useRef<number | null>(null),
    index = CAR_VARIANTS.indexOf(id),
    spec = streetTuning(id);
  function cycle(step: number) {
    const next =
      CAR_VARIANTS[(index + step + CAR_VARIANTS.length) % CAR_VARIANTS.length];
    choose(next);
    dye(paintOf(next));
    angle.current = 0.82;
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.key === "Escape") back();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        cycle(e.key === "ArrowRight" ? 1 : -1);
      if (
        e.key === "Enter" &&
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement)
      )
        onStart(id);
    }
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  });
  return (
    <div className="ns-bay">
      <div
        className="ns-stage"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = e.clientX;
          show(0);
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onPointerMove={(e) => {
          if (drag.current !== null) {
            angle.current += (e.clientX - drag.current) * 0.009;
            drag.current = e.clientX;
          }
        }}
      >
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [13, 5, -14], near: 0.04, far: 80, fov: 36 }}
        >
          <Bay {...{ id, paint, view, lights, angle }} />
        </Canvas>
      </div>
      <header>
        <button onClick={back}>
          ←　{driver}　/　{cityLabel}
        </button>
        <span>✦　Northstar Motor Club</span>
      </header>
      <section>
        <small>02　 /　 Select your car　　0{index + 1} — 06</small>
        <h2>{getGameCarConfig(id).label}</h2>
        <p>{notes[id]}</p>
        <div className="ns-spec">
          {Math.round(spec.maxSpeed * 3.6)} km/h　 {spec.mass} kg　{" "}
          {spec.accel.toFixed(1)} m/s²
        </div>
        <div className="ns-swatches">
          {paints.map((c, i) => (
            <button
              key={c}
              style={{ background: c }}
              aria-label={
                [
                  "Vermilion",
                  "Marigold",
                  "Jade",
                  "Cobalt",
                  "Ivory",
                  "Ink",
                  "Orchid",
                ][i]
              }
              aria-pressed={paint === c}
              onClick={() => {
                dye(c);
                try {
                  localStorage.setItem("northstar.paint." + id, c);
                } catch {}
              }}
            />
          ))}
        </div>
        <div className="ns-options">
          <button onClick={() => light(!lights)}>
            Lights {lights ? "on" : "off"}
          </button>
          <button onClick={() => rev(id)}>Rev engine</button>
        </div>
        <div className="ns-shift">
          <button aria-label="Previous vehicle" onClick={() => cycle(-1)}>
            ←
          </button>
          <button aria-label="Next vehicle" onClick={() => cycle(1)}>
            →
          </button>
          <button className="ns-go" onClick={() => onStart(id)}>
            Drive
          </button>
        </div>
      </section>
      <nav className="ns-options">
        {views.map((v, i) => (
          <button key={v} aria-pressed={view === i} onClick={() => show(i)}>
            {v}
          </button>
        ))}
      </nav>
    </div>
  );
}
