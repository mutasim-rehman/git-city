"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { ground, type Point, type Space } from "@/game/airspace";
import { inputCode } from "@/game/input/bindings";
import { surface } from "@/lib/city/relief";
import { darkroom, MOODS, type Print } from "@/ink/darkroom";
import type { Climate } from "./Climate";
import { clockText, fit, FRAMES, lineOf, loadFonts, momentAt, paintFrame, placeAt, urduFor, type FrameId, type Rect } from "./PhotoFrames";

/** What the page tells the camera. Read once a frame, so moving never redraws the page. */
const lens = { yaw: 0, pitch: 0, roll: 0, fov: 55, keys: new Set<string>(), picture: null as Rect | null };
/** How far the camera may go from you, along the ground and up. The city is only drawn in full round your car. */
const LEASH = 130, CEILING = 110;
const CLOSE = 24, WIDE = 82, FLASH = 420;

type Pose = Point & { y?: number; yaw: number };
const eye = new T.Vector3(), next = new T.Vector3(), way = new T.Vector3(), turn = new T.Euler(0, 0, 0, "YXZ"), up = new T.Vector3(0, 1, 0), aim = new T.Matrix4();

/** The free camera. It stops at walls, ground, water and cars. */
export function PhotoRig({ space, car, solid }: { space: Space; car: { current: Pose }; solid: boolean }) {
  const camera = useThree((s) => s.camera), size = useThree((s) => s.size), store = useThree((s) => s.get);
  const pace = useRef(new T.Vector3()), started = useRef(false);
  useEffect(() => () => {
    const cam = camera as T.PerspectiveCamera, now = store().size;
    cam.clearViewOffset();
    Object.assign(cam, { fov: 55, aspect: now.width / Math.max(1, now.height) });
    cam.updateProjectionMatrix();
  }, [camera, store]);
  useFrame(({ camera }, delta) => {
    const cam = camera as T.PerspectiveCamera, dt = Math.min(delta, 0.06), at = car.current, held = lens.keys, floor = ground(at.x, at.z);
    if (!started.current) {
      started.current = true;
      eye.copy(cam.position);
      // Coming from the aerial view: start behind the car.
      if (eye.distanceTo(way.set(at.x, floor, at.z)) > 60) {
        eye.set(at.x + Math.sin(at.yaw) * 15, floor + 4.4, at.z + Math.cos(at.yaw) * 15);
        way.set(at.x, floor + 2, at.z);
        space.clip(eye, way);
        turn.setFromRotationMatrix(aim.lookAt(eye, way, up));
      } else turn.setFromQuaternion(cam.quaternion);
      lens.yaw = turn.y;
      lens.pitch = turn.x;
    }
    const on = (k: string) => Number(held.has(k)), swing = 1.15 * dt * (lens.fov / 55);
    lens.yaw += (on("ArrowLeft") - on("ArrowRight")) * swing;
    lens.pitch = T.MathUtils.clamp(lens.pitch + (on("ArrowUp") - on("ArrowDown")) * swing, -1.45, 1.45);
    const fast = on("ShiftLeft") || on("ShiftRight") ? 30 : 9, ahead = on("KeyW") - on("KeyS"), side = on("KeyD") - on("KeyA");
    const sn = Math.sin(lens.yaw), cs = Math.cos(lens.yaw);
    way.set(cs * side - sn * ahead, 0, -cs * ahead - sn * side);
    if (way.lengthSq() > 1) way.normalize();
    way.y = on("KeyE") - on("KeyQ");
    pace.current.lerp(way.multiplyScalar(fast), 1 - Math.exp(-dt * 9));
    // A car that is already on top of the camera must not hold it there.
    const cars = (solid ? [...space.traffic, at] : space.traffic).filter((c) => Math.hypot(c.x - eye.x, c.z - eye.z) > 3.7);
    // One direction at a time, so the camera slides along a wall instead of sticking to it.
    for (const axis of ["x", "z", "y"] as const) {
      const step = pace.current[axis] * dt;
      if (Math.abs(step) < 1e-5) continue;
      next.copy(eye);
      next[axis] += step;
      const before = Math.hypot(eye.x - at.x, eye.z - at.z), after = Math.hypot(next.x - at.x, next.z - at.z);
      if (after > LEASH && after > before) continue;
      if (axis === "y" && step > 0 && next.y > Math.max(floor, ground(next.x, next.z)) + CEILING) continue;
      space.clip(next, eye, cars);
      eye.copy(next);
    }
    eye.y = Math.max(eye.y, ground(eye.x, eye.z) + 0.7, surface(eye.x, eye.z) + 0.7);
    cam.position.copy(eye);
    cam.quaternion.setFromEuler(turn.set(lens.pitch, lens.yaw, lens.roll));
    // The lens belongs to the picture inside the frame. The screen shows a little more all round it.
    const p = lens.picture, w = p?.w || size.width, h = p?.h || size.height;
    const fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(lens.fov) / 2) * Math.sqrt(1.6 / (w / h))));
    Object.assign(cam, { fov });
    cam.setViewOffset(w, h, -(p?.x ?? 0), -(p?.y ?? 0), size.width, size.height);
  });
  return null;
}

const TAKEN = "git-city-photos";
const taken = () => { try { return Number(localStorage.getItem(TAKEN)) || 0; } catch { return 0; } };
const MOVES = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ShiftLeft", "ShiftRight", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
const SKIES = ["Clear", "Cloud", "Fog", "Rain", "Snow"];

type Scene = { car: boolean; still: boolean };
type Props = { climate: Climate; city: string; pose: Point | null; scene: Scene; onScene: (s: Scene) => void; onLeave: () => void };

/** The page over the city: the frame, the controls and the shutter. */
export function PhotoDesk({ climate, city, pose, scene, onScene, onLeave }: Props) {
  const root = useRef<HTMLDivElement>(null), sheet = useRef<HTMLCanvasElement>(null), grip = useRef<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [frame, setFrame] = useState<FrameId>("page");
  const [own, setOwn] = useState<string | null>(null);
  const [fov, setFov] = useState(55), [tilt, setTilt] = useState(0), [mood, setMood] = useState(0);
  const [thirds, setThirds] = useState(false), [open, setOpen] = useState(true), [busy, setBusy] = useState(false);
  const [count, setCount] = useState(taken), [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<{ url: string; name: string } | null>(null), [trouble, setTrouble] = useState("");
  const { hour, sky } = climate, place = placeAt(pose), moment = momentAt(hour, sky);
  const words = useMemo(
    () => ({ place, urdu: urduFor(place), moment, own, number: count + 1, city: city.slice(0, 1).toUpperCase() + city.slice(1), hour }),
    [place, moment, own, count, city, hour],
  );

  const { w, h } = size, narrow = w < 820;
  const view = useMemo(() => {
    const edge = narrow ? 14 : 30, screen = { x: 0, y: 0, w, h };
    const area = { x: edge, y: edge, w: w - 2 * edge, h: h - 2 * edge };
    if (open) {
      if (narrow) area.h = h * 0.5 - 2 * edge;
      else area.w = w - 372 - edge;
    }
    return fit(frame, area, screen);
  }, [w, h, narrow, open, frame]);

  // Time and weather stand still in here, and go on as they were when you leave.
  const [was] = useState(climate);
  useEffect(() => {
    was.play(false);
    was.cycle(false);
    return () => {
      was.set(was.hour);
      was.change(was.sky);
      was.play(was.auto);
      was.cycle(was.dynamic);
    };
  }, [was]);
  useEffect(() => {
    let here = true;
    const box = root.current;
    void loadFonts().then(() => { if (here) setReady(true); });
    box?.focus();
    const watch = new ResizeObserver(([e]) => { if (e) setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }); });
    if (box) watch.observe(box);
    return () => {
      here = false;
      watch.disconnect();
      lens.keys.clear();
      Object.assign(lens, { roll: 0, fov: 55, picture: null });
      Object.assign(darkroom, { mood: 0, share: 1, job: null });
    };
  }, []);
  useEffect(() => {
    const framed = w > 0 && frame !== "none";
    Object.assign(lens, { fov, roll: T.MathUtils.degToRad(-tilt), picture: framed ? view.picture : null });
    Object.assign(darkroom, { mood, share: framed ? view.picture.h / Math.max(1, h) : 1 });
  }, [fov, tilt, mood, frame, view, w, h]);

  // The frame on the screen. The same function draws it into the file.
  useEffect(() => {
    const c = sheet.current?.getContext("2d");
    if (!c || !w) return;
    const k = Math.min(2, window.devicePixelRatio || 1), { page, picture } = view;
    c.canvas.width = w * k;
    c.canvas.height = h * k;
    c.scale(k, k);
    if (frame !== "none") {
      c.fillStyle = "#17181dcc";
      c.beginPath();
      c.rect(0, 0, w, h);
      c.rect(page.x, page.y, page.w, page.h);
      c.fill("evenodd");
      paintFrame(c, frame, page, picture, words);
    }
    if (thirds) {
      c.beginPath();
      for (const t of [1 / 3, 2 / 3]) {
        c.moveTo(picture.x + picture.w * t, picture.y); c.lineTo(picture.x + picture.w * t, picture.y + picture.h);
        c.moveTo(picture.x, picture.y + picture.h * t); c.lineTo(picture.x + picture.w, picture.y + picture.h * t);
      }
      c.strokeStyle = "#17181d99"; c.lineWidth = 3; c.stroke();
      c.strokeStyle = "#fcf4e2cc"; c.lineWidth = 1; c.stroke();
    }
  }, [w, h, view, frame, words, thirds, ready]);

  useEffect(() => {
    if (!saved && !trouble) return;
    const id = window.setTimeout(() => { setSaved(null); setTrouble(""); }, 6000);
    return () => window.clearTimeout(id);
  }, [saved, trouble]);
  useEffect(() => () => { if (saved) URL.revokeObjectURL(saved.url); }, [saved]);

  const shoot = () => {
    if (busy || !w) return;
    setBusy(true);
    setSaved(null);
    setTrouble("");
    const began = performance.now();
    // The card with the controls stays away until the flash is over.
    const later = (then: () => void) => window.setTimeout(() => { setBusy(false); then(); }, Math.max(0, FLASH - (performance.now() - began)));
    const fail = () => { later(() => setTrouble("The picture could not be saved. Try again.")); };
    // The long side of the whole page is 2560 dots, or less if the graphics card refuses.
    const { page, picture } = view, part = picture.w / page.w, tall = Math.min(1, page.w / page.h);
    const done = (print: Print | null) => {
      const s = print ? print.width / picture.w : 1, c = document.createElement("canvas"), x = c.getContext("2d");
      if (!print || !x) return fail();
      c.width = Math.round(page.w * s);
      c.height = Math.round(page.h * s);
      const inside = { x: Math.round((picture.x - page.x) * s), y: Math.round((picture.y - page.y) * s), w: print.width, h: print.height };
      x.putImageData(new ImageData(print.pixels, print.width, print.height), inside.x, inside.y);
      paintFrame(x, frame, { x: 0, y: 0, w: c.width, h: c.height }, inside, words);
      c.toBlob((blob) => {
        if (!blob) return fail();
        const url = URL.createObjectURL(blob), link = document.createElement("a");
        const name = `git-city-${words.place.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${words.number}.png`;
        link.href = url;
        link.download = name;
        link.click();
        try { localStorage.setItem(TAKEN, String(words.number)); } catch {}
        later(() => { setCount(words.number); setSaved({ url, name }); });
      }, "image/png");
    };
    Object.assign(darkroom, { job: { aspect: picture.w / picture.h, widths: [2560, 1920, 1280].map((n) => Math.round(n * tall * part)), done } });
  };

  const act = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.code === "Tab" || /^F\d/.test(e.code)) return;
    // From here on nothing you press may drive the game.
    e.stopImmediatePropagation();
    const box = e.target as HTMLElement, kind = box instanceof HTMLInputElement ? box.type : "";
    if (kind === "text") {
      if (e.code === "Escape" || e.code === "Enter") { e.preventDefault(); root.current?.focus(); }
      return;
    }
    if (kind === "range" && /^(Arrow|Page|Home|End)/.test(e.code)) return;
    if ((e.code === "Enter" || e.code === "Space") && (kind === "checkbox" || box.closest?.("button"))) return;
    const code = inputCode(e);
    if (MOVES.includes(code)) { e.preventDefault(); lens.keys.add(code); return; }
    if (code === "KeyZ") setTilt((v) => Math.max(-45, v - 1));
    if (code === "KeyX") setTilt((v) => Math.min(45, v + 1));
    if (e.code === "Equal" || e.code === "NumpadAdd") setFov((v) => Math.max(CLOSE, v - 2));
    if (e.code === "Minus" || e.code === "NumpadSubtract") setFov((v) => Math.min(WIDE, v + 2));
    if (e.repeat) return;
    const wanted = FRAMES[Number(/^Digit(\d)$/.exec(e.code)?.[1] ?? 0) - 1];
    if (wanted) setFrame(wanted.id);
    if (e.code === "Escape") onLeave();
    if (e.code === "Enter") { e.preventDefault(); shoot(); }
    if (code === "KeyC") setMood((v) => (v + 1) % MOODS.length);
    if (code === "KeyG") setThirds((v) => !v);
    if (code === "KeyH") setOpen((v) => !v);
    if (code === "KeyV") onScene({ ...scene, car: !scene.car });
    if (code === "KeyF") onScene({ ...scene, still: !scene.still });
  };
  const keys = useRef(act);
  useEffect(() => { keys.current = act; });
  useEffect(() => {
    const down = (e: KeyboardEvent) => keys.current(e), lift = (e: KeyboardEvent) => { lens.keys.delete(inputCode(e)); }, blur = () => lens.keys.clear();
    window.addEventListener("keydown", down, true);
    window.addEventListener("keyup", lift, true);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down, true);
      window.removeEventListener("keyup", lift, true);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const grab = (e: PointerEvent<HTMLCanvasElement>) => {
    grip.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    root.current?.focus();
  };
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = grip.current;
    if (!g) return;
    const k = 0.0026 * (fov / 55), pitch = T.MathUtils.clamp(lens.pitch + (e.clientY - g.y) * k, -1.45, 1.45);
    Object.assign(lens, { yaw: lens.yaw + (e.clientX - g.x) * k, pitch });
    grip.current = { x: e.clientX, y: e.clientY };
  };
  const letGo = () => { grip.current = null; };
  const coming = (sky === 3 && climate.rain < 0.85) || (sky === 4 && climate.snow < 0.85) || (sky === 2 && climate.mist < 0.85);
  const filled = frame === "post" ? moment : frame === "cover" ? place : `${place}, ${moment}`;

  return (
    <div ref={root} tabIndex={-1} className="photo" role="region" aria-label="Photo mode">
      <canvas ref={sheet} role="img" aria-label={"Your picture. " + lineOf(words)}
        onPointerDown={grab} onPointerMove={drag} onPointerUp={letGo} onPointerCancel={letGo}
        onWheel={(e) => { const by = Math.sign(e.deltaY) * 2; setFov((v) => T.MathUtils.clamp(v + by, CLOSE, WIDE)); }} />
      {busy && <i className="photo-flash" />}
      {open && !busy && <section className="pp photo-panel" aria-label="Photo controls">
        <header><span className="pp-tag">Photo mode</span><button className="pp-btn small" onClick={onLeave}>Leave <kbd>Esc</kbd></button></header>
        <div className="photo-frames" role="group" aria-label="Frame">
          {FRAMES.map((f, i) => <button key={f.id} aria-pressed={frame === f.id} onClick={() => setFrame(f.id)} title={`Key ${i + 1}`}><i data-frame={f.id} aria-hidden="true" />{f.name}</button>)}
        </div>
        {frame !== "none" && <div className="photo-line">
          <label htmlFor="photo-caption">Caption</label>
          {own !== null && <button onClick={() => setOwn(null)}>Fill it in for me</button>}
          <input id="photo-caption" type="text" autoComplete="off" maxLength={90} value={own ?? filled} onChange={(e) => setOwn(e.target.value)} />
        </div>}
        <div className="photo-dials">
          <label htmlFor="photo-zoom">Zoom</label>
          <input id="photo-zoom" type="range" min={CLOSE} max={WIDE} value={CLOSE + WIDE - fov} aria-valuetext={fov > 62 ? "wide" : fov < 40 ? "close" : "normal"} onChange={(e) => setFov(CLOSE + WIDE - Number(e.target.value))} />
          <output>{(55 / fov).toFixed(1)}×</output>
          <label htmlFor="photo-tilt">Tilt</label>
          <input id="photo-tilt" type="range" min="-45" max="45" value={tilt} aria-valuetext={tilt + " degrees"} onChange={(e) => setTilt(Number(e.target.value))} onDoubleClick={() => setTilt(0)} />
          <output>{tilt}°</output>
          <label htmlFor="photo-hour">Time</label>
          <input id="photo-hour" type="range" min="0" max="23.9" step=".1" value={hour} aria-valuetext={moment} onChange={(e) => climate.set(Number(e.target.value))} />
          <output>{clockText(hour)} {hour < 12 ? "am" : "pm"}</output>
        </div>
        <div className="photo-row" role="group" aria-label="Weather">
          {SKIES.map((s, i) => <button key={s} aria-pressed={sky === i} onClick={() => climate.change(i)}>{s}</button>)}
        </div>
        {coming && <small role="status">The weather is on its way.</small>}
        <div className="photo-row" role="group" aria-label="Colours">
          {MOODS.map((m, i) => <button key={m} aria-pressed={mood === i} onClick={() => setMood(i)}>{m}</button>)}
        </div>
        <div className="photo-ticks">
          <label><input type="checkbox" checked={scene.car} onChange={(e) => onScene({ ...scene, car: e.target.checked })} />My car</label>
          <label><input type="checkbox" checked={scene.still} onChange={(e) => onScene({ ...scene, still: e.target.checked })} />Hold still</label>
          <label><input type="checkbox" checked={thirds} onChange={(e) => setThirds(e.target.checked)} />Thirds</label>
        </div>
        <button className="pp-btn go" onClick={shoot}>Save the picture <kbd>Enter</kbd></button>
        <p><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> move, <kbd>Q</kbd><kbd>E</kbd> down and up, drag to look, <kbd>H</kbd> hides this card</p>
      </section>}
      {!open && !busy && !saved && !trouble && <button className="pp-btn small photo-back" onClick={() => setOpen(true)}>Controls <kbd>H</kbd></button>}
      <div role="status" aria-live="polite">
        {!busy && (saved || trouble) && <div className="pp photo-saved">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {saved && <img src={saved.url} alt="" />}<span><strong>{trouble || "Saved"}</strong>{saved && <small>{saved.name}</small>}</span>
        </div>}
      </div>
    </div>
  );
}
