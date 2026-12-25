"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, advance, useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { wet } from "@/components/city/Surfaces";
import { ground } from "@/game/airspace";
import { lush } from "@/ink/nature/Grove";
import { birds, flock } from "@/ink/basant";
import { inkUniforms } from "@/ink/language";
import { masonry } from "@/ink/build/masonry";
import { M } from "@/ink/build/press";
import { sunAt } from "@/ink/chapters";
import { find as findBall, sceneAt } from "@/ink/build/cricket";
import { GARAGES, garagePoint } from "@/lib/city/garages";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { railAt, trainAt } from "@/lib/city/railway";
import { pass } from "@/lib/city/relief";
import { CURVED_CORRIDORS } from "@/lib/city/roadNetwork";
import { stops } from "@/game/post";
import { cabinPlan } from "@/game/content/Cabin";
import { cabin, MOVE } from "@/game/content/cabinInk";
import { profiles } from "@/game/content/vehicleShapes";
import type { CarVariant } from "@/game/content/cars";
import type { CityLayoutResult } from "@/lib/city/layout";
import * as lens from "./camera";
import { Stage, airOf, pinned } from "./Stage";
import type { Reel } from "./Actors";
import { lie } from "./road";
import type { Shot } from "./shot";
import { PLAIN, filmStock, type Grade, type Shutter, type Stock } from "./stock";

/**
 * The projector. It takes orders from the studio (film/studio.mjs): draw one still
 * of a shot, or roll a take frame by frame. Time only moves when a frame asks for it,
 * so a frame may take a second or a minute and the film stays just as smooth.
 */

type Order = { id: number; kind: "still" | "take" | "ping" | "ask"; shot: string; code?: string; at?: number[]; from?: number; to?: number; fps?: number; w: number; h: number; moments?: number; points?: number; fresh?: boolean; name?: string; book: string };
/** Everything a shot list can ask for: the camera's own tools, and the plan of the world. */
const kit = {
  ...lens, T, ground, pinned, pass, railAt, trainAt, sunAt, garagePoint, sceneAt, findBall,
  places: WORLD_DESTINATIONS, garages: GARAGES, stops, profiles, birds, flock,
  /** The material that walls, streets and road paint are made of, and the number of every matter. */
  masonry, M,
  /** What moves inside a car: the turn of every part that hangs or points. */
  cabin, MOVE,
  /** The driver's eye in a car, in the car's own coordinates. */
  driver: (id: CarVariant) => cabinPlan(id).eye,
  /**
   * From a car's own coordinates (x right, y up, -z ahead) to the world, at one moment of its ride.
   * A camera fixed to a car uses it, and so does anything that has to meet a car.
   */
  body(r: lens.Ride, lift = 0, soft = 0) {
    const { y, slope, bank } = lie(r.x, r.z, r.yaw, soft);
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(slope + r.pitch, r.yaw, bank + r.roll, "YXZ")).setPosition(r.x, y + 0.1 + lift, r.z);
    return (p: lens.V3): lens.V3 => { const v = new T.Vector3(...p).applyMatrix4(m); return [v.x, v.y, v.z]; };
  },
  roads: Object.fromEntries(CURVED_CORRIDORS.map((c) => [c.id, c.points])) as Record<string, { x: number; z: number; y: number }[]>,
  layout: null as CityLayoutResult | null,
  /** A lane of a road as points on the ground, `side` units to the right of the middle, from point `a` to point `b` (backwards when b is smaller). */
  lane(road: { x: number; z: number }[], side = 0, a = 0, b = road.length - 1): [number, number][] {
    const list = a <= b ? road.slice(a, b + 1) : road.slice(b, a + 1).reverse();
    return list.map((p, i) => { const u = list[Math.max(0, i - 1)]!, w = list[Math.min(list.length - 1, i + 1)]!, l = Math.hypot(w.x - u.x, w.z - u.z) || 1; return [p.x - ((w.z - u.z) / l) * side, p.z + ((w.x - u.x) / l) * side]; });
  },
};
export type Kit = typeof kit;

const EPOCH = 1_797_000_000, star = inkUniforms.inkGuide.value.clone();
const real = { now: performance.now.bind(performance), date: Date.now.bind(Date), random: Math.random };
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
let film: number | null = null;
/** While a shot runs, the clocks of the browser show the time inside the film. */
function clocks(on: boolean) {
  performance.now = on ? () => (film ?? 0) * 1000 : real.now;
  Date.now = on ? () => Math.floor((EPOCH + (film ?? 0)) * 1000) : real.date;
}
function deal(seed: number) {
  let a = seed >>> 0;
  Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

type Live = { scene: T.Scene; camera: T.PerspectiveCamera; gl: T.WebGLRenderer; clock: T.Clock };
function Hold({ take }: { take: (l: Live) => void }) {
  const { scene, camera, gl, clock } = useThree();
  useEffect(() => take({ scene, camera: camera as T.PerspectiveCamera, gl, clock }), [scene, camera, gl, clock, take]);
  // Having a painter of its own tells the canvas not to draw by itself.
  useFrame(noop, 1);
  return null;
}
const noop = () => {};
/** The shot list lies outside the game's bundle, so it can change while the world stays loaded. */
const fetchBook = new Function("at", "return import(at)") as (at: string) => Promise<{ default: (k: Kit) => Shot[] }>;

const post = (path: string, body: BodyInit) => fetch(path, { method: "POST", body }).then((r) => { if (!r.ok) throw Error(path + " " + r.status); });

export function Theatre({ layout }: { layout: CityLayoutResult }) {
  const [shot, show] = useState<Shot | null>(null), live = useRef<Live | null>(null), stock = useRef<Stock | null>(null), done = useRef(0);
  const air = useMemo(() => airOf(), []), reel = useMemo<Reel>(() => ({ t: 0, hour: 12, rain: 0 }), []), heart = useMemo(() => ({ x: 0, y: 0, z: -200, yaw: 0, speed: 0 }), []), pin = useMemo(() => new T.Object3D(), []);
  const parts = useMemo(() => ({ settled: (p: number) => void (done.current = p), take: (l: Live) => void (live.current = l) }), []);

  useEffect(() => {
    kit.layout = layout;
    let running = true, now = 100, current = "", book: Shot[] = [], version = "";
    deal(1);

    /** The camera and the air at one moment of a shot. */
    const set = (s: Shot, t: number) => {
      const cam = live.current!.camera, f = s.camera(t);
      reel.t = t;
      air.hour = reel.hour = typeof s.hour === "function" ? s.hour(t) : s.hour;
      Object.assign(air, { cloud: 0, rain: 0, mist: 0, snow: 0 }, s.weather);
      reel.rain = air.rain;
      wet.value = s.wet ?? Math.min(1, air.rain + 0.18 * air.snow);
      const at = typeof s.heart === "function" ? s.heart(t) : s.heart;
      heart.x = at ? at[0] : f.at[0]; heart.z = at ? at[1] : f.at[2];
      cam.near = s.near ?? 0.3; cam.far = s.far ?? 6500;
      cam.fov = lens.lensAngle(f.mm, cam.aspect);
      cam.position.set(...f.eye);
      cam.up.set(0, 1, 0);
      cam.lookAt(...f.at);
      if (f.roll) cam.rotateZ((-f.roll * Math.PI) / 180);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      const far = f.focus === undefined ? f.at : f.focus;
      const sharp = typeof far === "number" ? far : new T.Vector3(...(far as lens.V3)).applyMatrix4(cam.matrixWorldInverse).z * -1;
      return { focus: Math.max(0.3, sharp), iris: f.iris ?? 0, shift: f.shift ?? 0 };
    };
    /** Move the world on to this second of the film. */
    const go = (s: Shot, t: number, to = (s.clock ?? 100) + t) => {
      const f = set(s, t), dt = to - now;
      film = now = to;
      advance(to);
      const { scene, camera } = live.current!;
      // Fog follows the weather slowly in the game. A film starts with the weather it wants.
      s.every?.(t, { scene, camera, uniforms: inkUniforms as unknown as Record<string, T.IUniform> });
      return { ...f, dt };
    };
    /** Wind the world's clock to a moment without playing what lies between, or its springs would be torn. */
    const wind = (to: number) => { const { clock } = live.current!; film = now = clock.elapsedTime = clock.oldTime = to; };

    async function open(o: Order) {
      if (o.book !== version) { book = (await fetchBook(o.book)).default(kit); version = o.book; }
      const s = book.find((b) => b.id === o.shot);
      if (!s) throw Error("no shot called " + o.shot);
      while (!live.current) await pause(20);
      const l = live.current;
      stock.current ??= filmStock(l.gl);
      stock.current.size(o.w, o.h);
      l.camera.aspect = o.w / o.h;
      // Only a change in the shot's own file builds the set again.
      const key = s.id + " " + (s.from ?? o.book);
      if (current !== key || o.fresh) {
        current = "";
        clocks(false);
        deal(hash(s.id));
        inkUniforms.inkGuide.value.copy(star);
        set(s, 0);
        // Pin the bend before anything is drawn.
        const f = s.camera(s.length / 2), way = Math.atan2(f.eye[0] - f.at[0], f.eye[2] - f.at[2]);
        const [px, pz, yaw] = Array.isArray(s.pin) ? s.pin : s.pin === "at" ? [f.at[0], f.at[2], way] : [f.eye[0], f.eye[2], way];
        pin.position.set(px, 0, pz); pin.rotation.set(0, yaw, 0); pin.updateMatrixWorld();
        show(null);
        await pause(30);
        show(s);
        await pause(60);
        // Let the city build itself in real time until nothing is left to do.
        const since = real.now(), here = s.set ?? "world";
        wind((s.clock ?? 100) - 60);
        for (let i = 0, calm = 0; calm < 25 && real.now() - since < 90000; i++) {
          // Look from the start, the middle and the end, so that all the camera will see is there.
          go(s, (i % 3) * (s.length / 2), now + 1 / 60);
          calm = here !== "world" || done.current === 100 ? calm + 1 : 0;
          await pause(12);
        }
        const w = await stock.current.warm(l.scene, l.camera);
        if (w.left) console.error(w.left + " shaders were not ready in time");
        current = key;
      }
      return s;
    }
    /** Run the world for a while before the first frame, so that nothing starts from nothing. */
    function warm(s: Shot, t: number) {
      deal(hash(s.id));
      clocks(true);
      const long = s.warm ?? 5, step = 1 / 60;
      wind((s.clock ?? 100) + t - long);
      for (let k = t - long; k < t - 1e-6; k += step) go(s, k);
    }
    const grade = (s: Shot, t: number): Grade => ({ ...PLAIN, ...(typeof s.grade === "function" ? s.grade(t) : s.grade) });
    const shutter = (s: Shot, o: Order): Shutter => ({ moments: o.moments ?? s.shutter?.moments ?? 12, points: o.points ?? s.shutter?.points ?? 3 });
    const frame = (s: Shot, o: Order, t: number, number: number) => {
      const l = live.current!, open_ = ((s.shutter?.angle ?? 180) / 360) / (o.fps ?? 30);
      stock.current!.expose(l.scene, l.camera, shutter(s, o), grade(s, t), (k) => go(s, t + k * open_), number);
    };

    async function still(o: Order) {
      const s = await open(o), l = live.current!, names: string[] = [];
      for (const t of o.at ?? [0]) {
        warm(s, t);
        frame(s, o, t, 0);
        const px = stock.current!.read(false), c = document.createElement("canvas");
        clocks(false);
        c.width = o.w; c.height = o.h;
        const x = c.getContext("2d")!, img = x.createImageData(o.w, o.h);
        for (let y = 0; y < o.h; y++) img.data.set(px.subarray((o.h - 1 - y) * o.w * 4, (o.h - y) * o.w * 4), y * o.w * 4);
        x.putImageData(img, 0, 0);
        const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.93)), name = (o.name ?? s.id) + (o.at && o.at.length > 1 ? "-" + t.toFixed(2) : "") + ".jpg";
        await post("/film/still?name=" + encodeURIComponent(name), blob);
        names.push(name);
      }
      return { names, calls: l.gl.info.render.calls, memory: l.gl.info.memory };
    }
    async function take(o: Order) {
      const s = await open(o), fps = o.fps ?? 30, from = o.from ?? 0, to = o.to ?? Math.round(s.length * fps);
      warm(s, from / fps);
      const began = real.now(), sending = new Set<Promise<void>>();
      for (let i = from; i < to; i++) {
        frame(s, o, i / fps, i);
        const bytes = stock.current!.read(true);
        while (sending.size > 2) await Promise.race(sending);
        const p: Promise<void> = post("/film/frame?job=" + o.id + "&i=" + (i - from), bytes).finally(() => sending.delete(p));
        sending.add(p);
        await Promise.resolve();
      }
      await Promise.all(sending);
      clocks(false);
      return { frames: to - from, ms: Math.round((real.now() - began) / (to - from)) };
    }

    void (async () => {
      const w = window as unknown as { __film?: string; __errors?: string[] };
      while (running) {
        let o: Order | null = null;
        try { o = await (await fetch("/film/next")).json(); } catch { /* the studio is gone for a moment */ }
        if (!o) { await pause(150); continue; }
        const errors = w.__errors ?? [], had = errors.length, began = real.now();
        let answer: Record<string, unknown>;
        try { answer = { ok: true, ...(o.kind === "still" ? await still(o) : o.kind === "take" ? await take(o) : o.kind === "ask" ? { said: JSON.stringify((new Function("k", "return (" + o.code + ")") as (k: Kit) => unknown)(kit)) } : { card: card(live.current?.gl) }) }; }
        catch (e) { answer = { ok: false, why: String((e as Error)?.stack ?? e).slice(0, 1200) }; current = ""; }
        clocks(false);
        await post("/film/done?job=" + o.id, JSON.stringify({ ...answer, seconds: (real.now() - began) / 1000, errors: errors.slice(had).slice(0, 5).map((e) => String(e).slice(0, 900)) }));
      }
    })();
    return () => { running = false; };
  }, [air, reel, heart, pin, layout]);

  return (
    <div style={{ width: 960, height: 402, background: "#000" }}>
      <Canvas frameloop="never" dpr={1} shadows="percentage" gl={{ antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" }} camera={{ position: [0, 40, 0], fov: 40, near: 0.3, far: 6500 }}>
        <Hold take={parts.take} />
        {shot && <Stage layout={layout} shot={shot} air={air} reel={reel} pin={pin} heart={heart} settled={parts.settled} />}
      </Canvas>
    </div>
  );
}
function card(gl?: T.WebGLRenderer) {
  if (!gl) return "no canvas yet";
  const c = gl.getContext(), e = c.getExtension("WEBGL_debug_renderer_info");
  return e ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "unknown";
}

/** How much more is drawn with care than in play. Has to be set before the world is laid out. */
export function plenty(reach = 2.2, most = 3) { lush.reach = reach; lush.most = most; }
