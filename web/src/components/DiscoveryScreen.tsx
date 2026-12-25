"use client";

/**
 * Inside the three places in Crown Park. A visit is a page of its own that lies
 * over the game: the city stops drawing while somebody looks round in here.
 */
import "@/components/city/worldShader";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as T from "three";
import type { CityId } from "@/lib/types";
import { release, sample, useLook } from "@/game/input/FreeLook";
import { releaseBend } from "@/components/city/bend";
import { solid } from "@/components/Cutaway";
import { Company, outfitFor, type Pose } from "@/components/city/People";
import { Finish } from "@/ink/Finish";
import { InkSky } from "@/ink/Sky";
import { RoomLight } from "@/ink/RoomLight";
import { NO_POOLS, inked, inkUniforms } from "@/ink/language";
import { ROOMS_BELOW, type Board, type Place, type Tower } from "@/ink/build/discoveries";
import { letterBoard } from "@/ink/build/sheets";

const clamp = T.MathUtils.clamp;
const KEYS: Record<string, "ahead" | "behind" | "left" | "right" | "turnLeft" | "turnRight"> = { KeyW: "ahead", ArrowUp: "ahead", KeyS: "behind", ArrowDown: "behind", KeyA: "left", KeyD: "right", ArrowLeft: "turnLeft", ArrowRight: "turnRight" };

/** A small table the shaders read: which lamps a point belongs to, then the lamps. */
function lampTable(b: Place) {
  const wide = 128, data = new Float32Array(wide * 16 * 4), put = (i: number, k: number, v: readonly number[], w = 0) => data.set([v[0]!, v[1]!, v[2]!, w], ((10 + k) * wide + i) * 4);
  b.lamps.forEach((g, i) => {
    for (let c = 0; c < wide; c++) {
      const x = b.left + ((c + 0.5) * b.width) / wide;
      if (x > g.from && x < g.to) for (let row = 0; row < 10; row++) data[(row * wide + c) * 4] = i + 1;
    }
    put(i, 0, g.at, g.reach); put(i, 1, g.hue); put(i, 2, g.shade); put(i, 3, g.at2, g.reach2); put(i, 4, g.hue2);
  });
  const t = new T.DataTexture(data, wide, 16, T.RGBAFormat, T.FloatType);
  t.minFilter = t.magFilter = T.NearestFilter;
  t.needsUpdate = true;
  return t;
}

/** A lettered sheet: a star map or a row of old numbers. */
function Sheet({ board }: { board: Board }) {
  const made = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((1024 * board.h) / board.w);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return { canvas, map, paint: inked(new T.MeshLambertMaterial({ map, transparent: false, alphaTest: 0.5 }), { indoors: true, true: true, line: 0, stroke: 0 }) };
  }, [board]);
  useEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => {
      if (!live) return;
      letterBoard(board.kind, made.canvas);
      made.map.needsUpdate = true;
    });
    return () => {
      live = false;
      made.map.dispose();
      made.paint.dispose();
    };
  }, [board, made]);
  return (
    <mesh material={made.paint} position={[board.x, board.y, board.z]} rotation={[0, board.yaw, 0]} receiveShadow>
      <planeGeometry args={[board.w, board.h]} />
    </mesh>
  );
}

export function Inside({ place }: { place: Place }) {
  const made = useMemo(() => {
    const group = new T.Group(), sunny = place.inlet[0] > 0, parts = [solid(place.shell, true, sunny), solid(place.things, true, true)];
    if (place.outside) parts.push(solid(place.outside, false, false));
    group.add(...parts);
    return { group, parts, table: lampTable(place) };
  }, [place]);
  useEffect(() => {
    const u = inkUniforms;
    u.inkRooms.value = made.table;
    u.inkHouse.value.set(place.left, -0.2, 128 / place.width, 10 / (place.high + 0.4));
    u.inkDeep.value.set(place.deep, 999);
    u.inkInlet.value.setRGB(...place.inlet);
    return () => {
      if (u.inkRooms.value === made.table) {
        u.inkRooms.value = NO_POOLS;
        u.inkHouse.value.set(0, 0, 1, 1);
        u.inkDeep.value.set(6.21, 999);
        u.inkInlet.value.setRGB(0, 0, 0);
      }
      made.table.dispose();
      for (const m of made.parts) m.geometry.dispose();
    };
  }, [made, place]);
  const company = useMemo(() => new Company(true), []);
  const cast = useMemo(() => place.people.map((p, i) => ({ ...p, outfit: outfitFor(211 + p.who * 17 + i * 5, p.look), beat: (i * 37) % 11 })), [place]);
  useFrame(({ camera, clock }) => {
    for (const p of cast) company.put(p.x, p.y, p.z, p.yaw, p.size ?? 1, p.outfit, { phase: clock.elapsedTime * 1.4 + p.beat, stride: 0, pose: p.pose as Pose });
    company.flush(camera);
  }, 0.4);
  return (
    <group>
      <primitive object={made.group} />
      <primitive object={company.group} />
      {place.boards.map((b, i) => (
        <Sheet key={i} board={b} />
      ))}
    </group>
  );
}

/** The visitor's eyes and feet. */
function Visitor({ place, near, leave }: { place: Place; near: (i: number | null, inSight: string) => void; leave: () => void }) {
  const look = useLook(true), held = useRef(new Set<string>()), at = useRef({ ...place.start, step: 0 }), last = useRef("");
  useEffect(() => {
    const keys = held.current;
    const down = (e: KeyboardEvent) => {
      const way = KEYS[e.code];
      if (e.code === "Escape") leave();
      else if (way) keys.add(way);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    const up = (e: KeyboardEvent) => void (KEYS[e.code] && keys.delete(KEYS[e.code]!)), clear = () => keys.clear();
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", up, true);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", up, true);
      window.removeEventListener("blur", clear);
      keys.clear();
    };
  }, [leave]);
  useFrame(({ camera }, delta) => {
    const k = held.current, me = at.current, dt = Math.min(delta, 0.05), on = (a: string, b: string) => Number(k.has(a)) - Number(k.has(b));
    me.yaw += on("turnLeft", "turnRight") * dt * 1.3;
    const a = sample(look.current, dt, false), way = me.yaw + a.yaw;
    let ahead = on("ahead", "behind"), side = on("right", "left");
    const l = Math.hypot(ahead, side);
    if (l > 1) { ahead /= l; side /= l; }
    const r = 0.34, hall = place.round;
    const blocked = (x: number, z: number) => place.solid.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r) || (!!hall && (z < hall.from ? Math.abs(x - hall.x) > (z < hall.from - 0.6 ? hall.half : 3.2) : Math.hypot(x - hall.x, z - hall.z) > hall.r));
    const x = clamp(me.x + (-Math.sin(way) * ahead + Math.cos(way) * side) * dt * 5, place.walk[0], place.walk[1]), z = clamp(me.z + (-Math.cos(way) * ahead - Math.sin(way) * side) * dt * 5, place.walk[2], place.walk[3]);
    // Along a table you slide, you do not stick.
    if (!blocked(x, me.z)) me.x = x;
    if (!blocked(me.x, z)) me.z = z;
    me.step += l ? dt * 7.5 : 0;
    camera.position.set(me.x, 2.42 + 0.03 * Math.sin(me.step), me.z);
    camera.rotation.set(-a.pitch, way, 0, "YXZ");
    // The nearest thing tells its story. Names show only for what is a few steps away, or a wall of names would hide the room.
    let best: number | null = null, far = 3.7, inSight = "";
    place.stories.forEach((s, i) => { const d = Math.hypot(s.x - me.x, s.z - me.z); if (d < 9) inSight += "," + i; if (d < far) { far = d; best = i; } });
    if (best + inSight !== last.current) { last.current = best + inSight; near(best, inSight); }
  });
  return null;
}

const NONE: Tower[] = [];
export function DiscoveryScreen({ city, kind, title, towers = NONE, back }: { city: CityId; kind: number; title: string; towers?: Tower[]; back: () => void }) {
  const place = useMemo(() => ROOMS_BELOW[kind]!(city, towers), [kind, city, towers]);
  const [beside, setBeside] = useState<number | null>(null), [picked, setPicked] = useState<number | null>(null), [names, setNames] = useState(""), [drawn, setDrawn] = useState(false);
  useEffect(() => releaseBend(), []);
  const near = useCallback((i: number | null, inSight: string) => { setBeside(i); setPicked(null); setNames(inSight); }, []);
  const leave = useCallback(() => { release(); back(); }, [back]);
  const story = place.stories[picked ?? beside ?? -1];
  return (
    <div className="gr visit">
      <div className="gr-stage">
        <Canvas shadows="percentage" dpr={[1, 1.5]} gl={{ antialias: false }} camera={{ position: [place.start.x, 2.42, place.start.z], near: 0.12, far: 1400, fov: 62 }}>
          <fog attach="fog" args={["#445a80", 160, 900]} />
          <InkSky radius={1200} cover={place.air.cloud} />
          <RoomLight air={place.air} dry at={place.middle} from={[place.middle[0] + place.sun[0], place.middle[1] + place.sun[1], place.middle[2] + place.sun[2]]} reach={place.reach} near={2} far={80} />
          <Inside place={place} />
          <Visitor place={place} near={near} leave={leave} />
          {place.stories.map((s, i) => names.split(",").includes(String(i)) && (
            <Html key={s.title} center position={[s.x, s.y, s.z]} zIndexRange={[18, 4]}>
              <button className="floor-tag" aria-pressed={story === s} onClick={() => setPicked(i)}>
                {s.title}
              </button>
            </Html>
          ))}
          <Finish tier="high" onDrawn={() => setDrawn(true)} />
        </Canvas>
      </div>
      {!drawn && <p className="gr-wait">Lighting the lamps</p>}
      <header className="gr-top">
        <button className="pp-btn small" onClick={leave}>
          ← Back to the park
        </button>
      </header>
      <section className="visit-card pp">
        <h2>{title}</h2>
        {story ? (
          <>
            <h3>{story.title}</h3>
            <p>{story.text}</p>
          </>
        ) : (
          <p>Walk up to something to read about it.</p>
        )}
      </section>
      <p className="visit-keys pp">
        <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> walk <kbd>←</kbd> <kbd>→</kbd> turn <kbd>Esc</kbd> leave
      </p>
    </div>
  );
}

/** Lays a visit over the whole page. Returns what takes it away again. */
export function openVisit(props: Parameters<typeof DiscoveryScreen>[0]) {
  const div = document.createElement("div");
  div.className = "visit-sheet";
  document.body.appendChild(div);
  const root = createRoot(div);
  root.render(<DiscoveryScreen {...props} />);
  return () => void setTimeout(() => { root.unmount(); div.remove(); });
}
