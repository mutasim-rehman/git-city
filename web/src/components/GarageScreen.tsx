"use client";

/**
 * The garage. First you pick which garage to visit, then a car from the three it
 * keeps. The same room opens when you drive into a garage in the city.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { paints, paintOf, type PaintFinishMode } from "@/game/content/Coachwork";
import { profiles } from "@/game/content/vehicleShapes";
import { CAR_STAT_LABELS, DIAL, getCarStats, getGameCarConfig, streetTuning, type CarVariant } from "@/game/content/cars";
import { GARAGES, garageById, garagesWith, type Garage } from "@/lib/city/garages";
import { SHEET } from "@/lib/city/cartography";
import { pass } from "@/lib/city/relief";
import { CURVED_CORRIDORS } from "@/lib/city/roadNetwork";
import { releaseBend } from "@/components/city/bend";
import { Workshop } from "@/components/Workshop";
import { LENS, LIFT, SWING } from "@/ink/build/cutaway";
import { KITS, STAGE, pageView, roofOf } from "@/ink/build/workshop";
import { Finish } from "@/ink/Finish";
import { InkSky } from "@/ink/Sky";
import { RoomLight } from "@/ink/RoomLight";
import type { InkMode } from "@/components/city/ink/Mode";

const VIEWS = ["Whole car", "Wheels", "Driver's seat", "Behind"];
const FINISHES: PaintFinishMode[] = ["gloss", "satin", "matte"];
const PAINT_NAMES = ["Basant yellow", "Multan red", "Pine green", "Lapis blue", "Limewash", "Midnight ink", "Rani pink"];
const clamp = T.MathUtils.clamp;
type Look = { step: "garage" | "car"; slot: number; view: number };
/** How far the disc turns for each view: three-quarter front, side, facing the drawing, and from behind. */
const TURNS = [2.32, 1.92, 0.16, -0.62];

/** The reader's eye: the whole page, or standing on the floor beside the car. */
function Shot({ look, garage, angle, shown, id }: { look: Look; garage: Garage; angle: React.RefObject<{ x: number; y: number }>; shown: React.RefObject<number>; id: CarVariant }) {
  const { size } = useThree();
  const roof = useMemo(() => roofOf(KITS[garage.id]!.roof), [garage]);
  const eye = useMemo(() => new T.Vector3(), []),
    aim = useMemo(() => new T.Vector3(), []),
    at = useMemo(() => new T.Vector3(0, 6, 6), []);
  const fresh = useRef(true);
  useFrame(({ camera, clock }, dt) => {
    if (!(camera instanceof T.PerspectiveCamera)) return;
    const slim = size.width < 740,
      wide = size.width / size.height,
      sway = Math.sin(clock.elapsedTime * 0.3);
    let fov = LENS;
    if (look.step === "garage") {
      const from = pageView(roof, wide * (slim ? 1 : 0.7), angle.current.x + 0.02 * sway, angle.current.y);
      eye.set(from.x, from.y, from.z);
      aim.set(...from.aim);
    } else {
      const [w, l, h, H, , , , , R] = profiles[id],
        s = Math.sin(shown.current),
        c = Math.cos(shown.current);
      // A point on the car, wherever the disc has turned it.
      const on = (v: T.Vector3, x: number, y: number, z: number) => v.set(STAGE.x + x * c + z * s, y + 0.1, STAGE.z - x * s + z * c);
      if (look.view === 1) {
        on(aim, -w, R * 1.02, -l * 0.6);
        eye.set(aim.x - 1.5 + 0.1 * sway, 1.5, aim.z + 6.2);
        aim.x += 0.35;
        fov = 32;
      } else if (look.view === 2) {
        on(eye, -w * 0.34, Math.min(H - 0.34, h + 0.56), -0.02);
        on(aim, -w * 0.24, h + 0.06, -2);
        fov = 70;
      } else {
        // The whole car has to fit in the part of the screen the paper leaves free.
        const d = Math.max(13.6, 5.6 / (Math.tan((17 * Math.PI) / 180) * wide * (slim ? 1 : 0.7)));
        eye.set(STAGE.x + 0.5 * sway, 2.35, STAGE.z + d);
        // The nose is nearest and largest, so the middle of the picture is a little in front of the middle of the car.
        aim.set(STAGE.x - (look.view === 0 ? 0.55 : 0), 2.15, STAGE.z);
        fov = 34;
      }
    }
    // The first picture is simply there. After that the eye travels.
    const f = fresh.current ? 1 : 1 - Math.exp(-dt * 4.4);
    fresh.current = false;
    camera.position.lerp(eye, f);
    at.lerp(aim, f);
    camera.lookAt(at);
    camera.fov += (fov - camera.fov) * f;
    camera.setViewOffset(size.width, size.height, slim ? 0 : -size.width * 0.14, slim ? size.height * (look.step === "garage" ? 0.16 : 0.2) : 0, size.width, size.height);
  });
  return null;
}

function Map({ chosen, pick }: { chosen: string; pick: (id: string) => void }) {
  const lines = useMemo(() => {
    const path = (p: { x: number; z: number }[]) => "M" + p.filter((_, i) => i % 2 === 0).map((q) => q.x.toFixed(0) + " " + q.z.toFixed(0)).join("L");
    return [path(pass), ...CURVED_CORRIDORS.map((c) => path(c.points))];
  }, []);
  return (
    <svg className="gr-map" viewBox="-2300 -3300 4600 4600" aria-label="Where the garages are">
      <image href={SHEET.small} x={SHEET.x} y={SHEET.z} width={SHEET.side} height={SHEET.side} />
      {["road", "road top"].map((c) => lines.map((d, i) => <path key={c + i} className={c} d={d} />))}
      {GARAGES.map((g, i) => (
        <g key={g.id} transform={`translate(${g.x} ${g.z})`} className={g.id === chosen ? "pin on" : "pin"} onClick={() => pick(g.id)}>
          <circle r={g.id === chosen ? 285 : 195} fill={g.id === chosen ? "#cf4b32" : "#f3e5c8"} />
          <text y={g.id === chosen ? 100 : 72} fontSize={g.id === chosen ? 330 : 230}>
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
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

export function GarageScreen({
  initialCar,
  initialGarage,
  visiting = false,
  inkMode = "off",
  onStart,
  back,
}: {
  initialCar: CarVariant;
  initialGarage: string;
  /** Set when the player drove in, so the garage is already chosen. */
  visiting?: boolean;
  inkMode?: InkMode;
  onStart: (car: CarVariant, garage: string) => void;
  back: () => void;
}) {
  const [garageId, setGarage] = useState(initialGarage);
  const garage = garageById(garageId),
    kit = KITS[garage.id]!,
    cars = garage.cars;
  const [look, setLook] = useState<Look>(() => ({ step: visiting ? "car" : "garage", slot: Math.max(0, cars.indexOf(initialCar)), view: 0 }));
  const [colors, setColors] = useState<Partial<Record<CarVariant, string>>>({});
  const [finish, setFinish] = useState<PaintFinishMode>("gloss"),
    [lights, setLights] = useState(true),
    [drawn, setDrawn] = useState(false);
  const angle = useRef({ x: SWING, y: LIFT }),
    turn = useRef(TURNS[0]!),
    shown = useRef(TURNS[0]!),
    grab = useRef<[number, number] | null>(null);
  // A sweep of black ink covers the page while the next one is drawn.
  const [wipe, setWipe] = useState<"" | "in" | "out">(""),
    turning = useRef(false);
  const id = cars[look.slot],
    spec = streetTuning(id),
    stats = getCarStats(id);
  const colorOf = (car: CarVariant) => colors[car] ?? paintOf(car);

  // The big world bends its streets. In here everything stands straight.
  useEffect(() => releaseBend(), []);
  const page = (then: () => void) => {
    if (turning.current) return;
    turning.current = true;
    setWipe("in");
    setTimeout(() => {
      then();
      requestAnimationFrame(() => requestAnimationFrame(() => setWipe("out")));
      turning.current = false;
    }, 190);
  };
  const visit = (next: string) => {
    if (next === garageId) return;
    page(() => {
      setGarage(next);
      const has = garageById(next).cars.indexOf(initialCar);
      setLook((l) => ({ ...l, slot: Math.max(0, has), view: 0 }));
      angle.current = { x: SWING, y: LIFT };
      turn.current = shown.current = TURNS[0]!;
    });
  };
  const show = (view: number) => {
    turn.current = TURNS[view]!;
    setLook((l) => ({ ...l, view }));
  };
  const step = (n: number) => {
    if (look.step === "garage") visit(GARAGES[(GARAGES.indexOf(garage) + n + GARAGES.length) % GARAGES.length].id);
    else
      page(() => {
        turn.current = shown.current = TURNS[0]!;
        setLook((l) => ({ ...l, slot: (l.slot + n + cars.length) % cars.length, view: 0 }));
      });
  };
  const leave = () => {
    if (look.step === "car" && !visiting) {
      turn.current = TURNS[0]!;
      setLook((l) => ({ ...l, step: "garage", view: 0 }));
    } else back();
  };
  const go = () => {
    if (look.step === "garage") setLook((l) => ({ ...l, step: "car" }));
    else onStart(id, garage.id);
  };
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (e.key === "Escape") leave();
      else if (e.key === "ArrowRight" || e.key === "ArrowDown") step(1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") step(-1);
      else if (e.key === "Enter" && !e.repeat && !(e.target instanceof HTMLButtonElement)) go();
      else return;
      e.stopPropagation();
      e.preventDefault();
    }
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  });

  return (
    <div className="gr">
      <div
        className="gr-stage"
        onPointerDown={(e) => (grab.current = [e.clientX, e.clientY])}
        onPointerMove={(e) => {
          if (!grab.current || !e.buttons) return;
          const dx = e.clientX - grab.current[0],
            dy = e.clientY - grab.current[1],
            a = angle.current;
          // On the page a drag moves the eye. Beside the car it turns the disc.
          if (look.step === "car") turn.current += dx * 0.009;
          else {
            a.x = clamp(a.x - dx * 0.003, -0.5, 0.5);
            a.y = clamp(a.y + dy * 0.003, -0.1, 0.5);
          }
          grab.current = [e.clientX, e.clientY];
        }}
      >
        <Canvas shadows="percentage" dpr={[1, 1.5]} gl={{ antialias: false }} camera={{ position: [6, 9, 50], near: 0.12, far: 700, fov: LENS }}>
          <fog attach="fog" args={["#d9b9a0", 95, 430]} />
          <InkSky radius={640} cover={0.12 + 0.6 * kit.air.cloud} />
          <RoomLight air={kit.air} dry={look.step === "car"} at={[1, 3, 6]} from={[1 + kit.from[0], 3 + kit.from[1], 6 + kit.from[2]]} reach={26} near={4} far={90} />
          <Workshop garage={garage} near={look.step === "car"} slot={look.slot} colorOf={colorOf} finish={finish} lights={lights} turn={turn} shown={shown} pick={(slot) => setLook({ step: "car", slot, view: 0 })} />
          <Shot look={look} garage={garage} angle={angle} shown={shown} id={id} />
          <Finish tier="high" onDrawn={() => setDrawn(true)} />
        </Canvas>
      </div>
      {!drawn && <p className="gr-wait">Drawing the garage</p>}
      {wipe && <div className={"gr-wipe " + wipe} onAnimationEnd={() => wipe === "out" && setWipe("")} />}

      <header className="gr-top">
        <button className="pp-btn small" onClick={leave}>
          ← {visiting ? "Back to the road" : look.step === "car" ? "All garages" : "Driver"}
        </button>
        {!visiting && (
          <ol className="gr-steps">
            <li>Driver</li>
            <li aria-current={look.step === "garage" ? "step" : undefined}>Garage</li>
            <li aria-current={look.step === "car" ? "step" : undefined}>Car</li>
          </ol>
        )}
      </header>

      {look.step === "garage" ? (
        <section className="gr-panel pp" key="garage">
          <h2>Pick a garage</h2>
          <p>Each one keeps three cars. You start your drive from its door.</p>
          <div className="gr-list">
            {GARAGES.map((g, i) => (
              <button key={g.id} aria-pressed={g.id === garage.id} onClick={() => visit(g.id)} onDoubleClick={go}>
                <b style={{ background: g.mark }}>{i + 1}</b>
                <span>
                  <strong>{g.name}</strong>
                  <small>{g.district}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="gr-about">
            <strong>{garage.known}</strong>
            <p>{garage.about}</p>
            <small>{cars.map((c) => getGameCarConfig(c).label).join("  ·  ")}</small>
          </div>
          <button className="pp-btn go" onClick={go}>
            Open the doors →
          </button>
        </section>
      ) : (
        <section className="gr-panel pp" key="car">
          <span className="pp-tag" style={{ background: garage.mark }}>
            {garage.name}
          </span>
          <h2>{getGameCarConfig(id).label}</h2>
          <p>{spec.character}</p>
          <ul className="gr-facts">
            <li>
              <b>{Math.round(spec.maxSpeed * DIAL)}</b> km/h
            </li>
            <li>
              <b>{spec.mass.toLocaleString()}</b> kg
            </li>
            <li>
              <b>{spec.layout}</b> {spec.layout === "All four" ? "driven" : "drive"}
            </li>
          </ul>
          <dl className="gr-stats">
            {CAR_STAT_LABELS.map(([key, label]) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd aria-label={stats[key] + " out of 100"}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} style={{ "--fill": clamp(stats[key] / 10 - i, 0, 1) } as React.CSSProperties} />
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <div className="gr-paint" role="group" aria-label="Paint">
            {paints.map((c, i) => (
              <button
                key={c}
                style={{ background: c }}
                aria-label={PAINT_NAMES[i]}
                title={PAINT_NAMES[i]}
                aria-pressed={colorOf(id) === c}
                onClick={() => {
                  setColors((old) => ({ ...old, [id]: c }));
                  try {
                    localStorage.setItem("northstar.paint." + id, c);
                  } catch {}
                }}
              />
            ))}
          </div>
          <div className="gr-row">
            <button className="pp-btn small" onClick={() => setLights(!lights)}>
              Lights {lights ? "on" : "off"}
            </button>
            <button className="pp-btn small" onClick={() => setFinish(FINISHES[(FINISHES.indexOf(finish) + 1) % 3])}>
              {finish[0].toUpperCase() + finish.slice(1)} paint
            </button>
            <button className="pp-btn small" onClick={() => rev(id)}>
              Rev it
            </button>
          </div>
          <div className="gr-row main">
            <button className="pp-btn" aria-label="Previous car" onClick={() => step(-1)}>
              ←
            </button>
            <button className="pp-btn" aria-label="Next car" onClick={() => step(1)}>
              →
            </button>
            <button className="pp-btn go" onClick={go}>
              {visiting ? "Take this one" : "Drive"}
            </button>
          </div>
          <small className="gr-note">
            {visiting ? "Every car leaves repaired and washed." : "Also kept at " + (new Intl.ListFormat("en").format(garagesWith(id).filter((g) => g !== garage).map((g) => g.name)) || "no other garage") + "."}
          </small>
        </section>
      )}
      {look.step === "garage" ? (
        <div className="gr-side pp">
          <Map chosen={garage.id} pick={visit} />
        </div>
      ) : (
        <nav className="gr-views">
          {VIEWS.map((v, i) => (
            <button key={v} className="pp-btn small" aria-pressed={look.view === i} onClick={() => show(i)}>
              {v}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
