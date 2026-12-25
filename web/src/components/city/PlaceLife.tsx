"use client";
import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { ground } from "@/game/airspace";
import { masonry } from "@/ink/build/masonry";
import { M, type Press } from "@/ink/build/press";
import { jib, load, MAST } from "@/ink/build/places/site";
import { coach, engine, van } from "@/ink/build/places/train";
import { model } from "@/ink/build/stamp";
import { millWheel, WHEEL } from "@/ink/land/beck";
import { inkUniforms } from "@/ink/language";
import { seen } from "@/ink/palette";
import { PLACES, placed } from "@/lib/city/places";
import { LINE, rail, railAt, trainAt } from "@/lib/city/railway";
import { citySchedule } from "@/lib/city/schedule";
import { windStrength } from "./Surfaces";

/** What moves at the special places: smoke over chimneys and stoves, the train to Kohsar, the mill wheel and the tower crane. */
const { floor, hypot, sin } = Math;
const PUFFS = 9, SEEN = 420;

/** One puff of comic-book smoke: three soft lobes in one skin. */
const puff = (p: Press, hue = "#d9cabb") => {
  p.ink(seen(hue), M.paint, { line: 1 });
  for (const [x, y, z, r] of [[0, 0, 0, 1], [0.74, 0.16, 0.2, 0.66], [-0.62, -0.1, -0.24, 0.6]] as const) {
    const ring: [number, number][] = [];
    for (let i = 0; i <= 5; i++) { const a = (i / 5 - 0.5) * Math.PI; ring.push([Math.max(0.02, Math.cos(a)) * r, y + Math.sin(a) * r]); }
    p.lathe(ring, x, 0, z, 9, true);
  }
};

/** Half a coach, so nothing pops out of sight before the tunnel has swallowed it. */
const HALF = 6, STEPS = [0, 10.9, 22.4, 33.9], BREATH = 72;
/** The mountain train. It backs in, waits at the platform and backs out again. With `own` it runs in the station's own coordinates. */
export function Train({ own = false }: { own?: boolean }) {
  const place = own ? (s: number) => ({ ...rail(s), y: 0 }) : railAt;
  const { group, cars, steam } = useMemo(() => {
    const group = new T.Group(), cars = [engine, (p: Press) => coach(p, 0), (p: Press) => coach(p, 1), van].map((draw) => { const m = new T.Mesh(model(draw), masonry()); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; group.add(m); return m; });
    const steam = new T.InstancedMesh(model((p) => puff(p, "#f1e8dc")), masonry(), BREATH);
    steam.frustumCulled = false; steam.raycast = () => {}; steam.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(steam);
    return { group, cars, steam };
  }, []);
  useEffect(() => () => { cars.forEach((m) => m.geometry.dispose()); steam.geometry.dispose(); steam.dispose(); }, [cars, steam]);
  const o = useMemo(() => new T.Object3D(), []), centre = useMemo(() => place(80), [own]); // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock, camera }) => {
    group.visible = hypot(camera.position.x - centre.x, camera.position.z - centre.z) < 620;
    if (!group.visible) return;
    const t = clock.elapsedTime, { s } = trainAt(t);
    cars.forEach((m, i) => {
      const at = s + STEPS[i]!, q = place(at);
      m.visible = at < LINE.mouth + HALF;
      m.position.set(q.x, q.y + 0.42, q.z);
      m.rotation.y = q.yaw;
    });
    // Each puff stays where the chimney was when it left it.
    let n = 0;
    const rate = 0.2;
    for (let i = 0; i < BREATH; i++) {
      const k = (t * rate + i / BREATH) % 1, { s: was, v: pull } = trainAt(t - k / rate);
      // Under way the puffs run together into one plume. At the platform the engine only breathes.
      if (was > LINE.mouth - 4 || (!pull && i % 5)) continue;
      const q = place(was), c = Math.cos(q.yaw), z = Math.sin(q.yaw), seed = i * 2.1, size = (0.32 + 1.5 * k ** 0.6) * (k > 0.6 ? 1 - ((k - 0.6) / 0.4) ** 1.5 : 1) * (pull ? 1.05 + 0.4 * sin(i * 2.4) : i % 2 ? 0.85 : 0.5);
      if (size < 0.02) continue;
      o.position.set(q.x + c * 3.45 + 2.6 * k ** 1.4 * (0.4 + windStrength.value), q.y + 5.6 + 8.5 * k ** 0.8 + (pull ? 0.9 * sin(i * 1.7) * k : 0), q.z - z * 3.45 + (pull ? 1.6 : 0.7) * sin(seed) * k);
      o.rotation.set(0.4 * sin(seed), seed + k, 0.3 * sin(seed * 1.7));
      o.scale.setScalar(size);
      o.updateMatrix();
      steam.setMatrixAt(n++, o.matrix);
    }
    steam.count = n;
    steam.instanceMatrix.needsUpdate = true;
  });
  return <primitive object={group} />;
}

/** Flashing lamps on police cars, ambulances and the fire engine. Two beats, like a real one. */
function Beacons() {
  const lamps = useMemo(() => placed().flatMap(({ dest, place, at }) => (place.blink ?? []).map(([lx, y, lz, hue], i) => { const [x, z] = at(lx, lz); return { x, y: (dest.sectorId >= 0 ? dest.y : ground(dest.x, dest.z)) + y, z, hue, beat: i * 0.5 }; })), []);
  const parts = useMemo(() => ["#5f8ff0", "#f0453a", "#ffb03c"].map((c) => { const m = new T.InstancedMesh(model((p) => p.ink(c, M.lamp, { phase: 8, line: 1 }).lathe([[0.02, -0.2], [0.26, -0.14], [0.24, 0.12], [0.02, 0.22]], 0, 0, 0, 8, true)), masonry(), Math.max(1, lamps.length)); m.frustumCulled = false; m.raycast = () => {}; m.count = 0; return m; }), [lamps]);
  useEffect(() => () => parts.forEach((m) => { m.geometry.dispose(); m.dispose(); }), [parts]);
  const o = useMemo(() => new T.Object3D(), []);
  useFrame(({ clock, camera }) => {
    const n = [0, 0, 0];
    for (const l of lamps) {
      if (hypot(camera.position.x - l.x, camera.position.z - l.z) > 240 || (clock.elapsedTime * 1.7 + l.beat) % 1 > 0.42) continue;
      o.position.set(l.x, l.y, l.z); o.updateMatrix(); parts[l.hue]!.setMatrixAt(n[l.hue]!++, o.matrix);
    }
    parts.forEach((m, i) => { m.count = n[i]!; m.visible = n[i]! > 0; m.instanceMatrix.needsUpdate = n[i]! > 0; });
  });
  return <>{parts.map((m, i) => <primitive key={i} object={m} />)}</>;
}

/** The mill wheel below the viaduct. */
function Mill() {
  const wheel = useMemo(() => { const m = new T.Mesh(model(millWheel), masonry()); m.position.set(WHEEL.x, WHEEL.y, WHEEL.z); m.rotation.order = "YXZ"; m.rotation.y = WHEEL.yaw; m.castShadow = m.receiveShadow = true; m.raycast = () => {}; return m; }, []);
  useEffect(() => () => wheel.geometry.dispose(), [wheel]);
  useFrame(({ clock, camera }) => { wheel.visible = hypot(camera.position.x - WHEEL.x, camera.position.z - WHEEL.z) < 260; if (wheel.visible) wheel.rotation.x = clock.elapsedTime * 0.55; });
  return <primitive object={wheel} />;
}

/** The arm of the tower crane. It works while the site works, and a pallet of bricks sways under it. */
function Crane({ hour, rain }: { hour: number; rain: number }) {
  const { group, hung, at } = useMemo(() => {
    const { dest, at: spot } = placed().find((p) => p.place === PLACES.construction)!, [x, z] = spot(MAST.x, MAST.z), group = new T.Group();
    const part = (draw: typeof jib) => { const m = new T.Mesh(model(draw), masonry()); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; return m; }, arm = part(jib), hung = part(load);
    hung.position.set(-23.9, 0.4, 0);
    group.position.set(x, dest.y + MAST.y, z);
    group.add(arm, hung);
    return { group, hung, at: { x, z } };
  }, []);
  useEffect(() => () => group.children.forEach((m) => (m as T.Mesh).geometry.dispose()), [group]);
  useFrame(({ clock, camera }) => {
    group.visible = hypot(camera.position.x - at.x, camera.position.z - at.z) < 1500;
    if (!group.visible) return;
    const t = clock.elapsedTime, busy = citySchedule(hour, rain, 0).construction;
    group.rotation.y = 0.5 + sin(t * 0.14) * 0.9 * (0.2 + 0.8 * busy);
    // The load trails behind the turn and never hangs quite still.
    hung.rotation.set(0.05 * sin(t * 0.14 + 1.3) + 0.035 * sin(t * 0.9), 0.4 * sin(t * 0.21), 0.03 * sin(t * 0.77 + 1) * (0.5 + windStrength.value));
  });
  return <primitive object={group} />;
}

export function PlaceLife({ hour, rain }: { hour: number; rain: number }) {
  const fires = useMemo(() => placed().flatMap(({ dest, place, at }) => (place.smoke ?? []).map(([lx, y, lz, size], i) => { const [x, z] = at(lx, lz); return { x, y: (dest.sectorId >= 0 ? dest.y : ground(dest.x, dest.z)) + y, z, size, seed: i * 3.7 + (Math.abs(dest.x) % 10) }; })), []);
  const smoke = useMemo(() => {
    const m = new T.InstancedMesh(model(puff), masonry(), Math.max(1, fires.length * PUFFS));
    m.frustumCulled = false;
    m.raycast = () => {};
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.count = 0;
    return m;
  }, [fires]);
  useEffect(() => () => { smoke.geometry.dispose(); smoke.dispose(); }, [smoke]);
  const o = useMemo(() => new T.Object3D(), []);

  useFrame(({ clock, camera }) => {
    const t = clock.elapsedTime, wind = windStrength.value, wet = inkUniforms.inkFall.value.x;
    let n = 0;
    for (const f of fires) {
      const away = hypot(camera.position.x - f.x, camera.position.z - f.z);
      if (away > SEEN) continue;
      for (let i = 0; i < PUFFS; i++) {
        const k = (t * 0.115 + i / PUFFS + f.seed) % 1, s = f.seed + i * 1.9 + floor(t * 0.115 + i / PUFFS + f.seed) * 0.7;
        // It swells, leans with the wind and shrinks away, for paper has no half-seen grey.
        const grow = 0.3 + 1.05 * k ** 0.7, fade = k > 0.62 ? 1 - ((k - 0.62) / 0.38) ** 1.6 : 1, size = f.size * grow * fade * (1 - 0.3 * wet) * (0.86 + 0.2 * sin(s * 5));
        if (size < 0.02) continue;
        o.position.set(f.x + f.size * (3.4 + 5 * wind) * k ** 1.5 + 0.35 * f.size * sin(s * 3 + k * 5), f.y + f.size * 7.4 * k ** 0.86, f.z + 1.2 * f.size * k ** 1.6 + 0.3 * f.size * sin(s * 2 + k * 4));
        o.rotation.set(0.4 * sin(s), s + k * 1.4, 0.4 * sin(s * 1.7));
        o.scale.setScalar(size);
        o.updateMatrix();
        smoke.setMatrixAt(n++, o.matrix);
      }
    }
    smoke.count = n;
    smoke.visible = n > 0;
    smoke.instanceMatrix.clearUpdateRanges();
    smoke.instanceMatrix.addUpdateRange(0, n * 16);
    smoke.instanceMatrix.needsUpdate = n > 0;
  });
  return <><primitive object={smoke} /><Beacons /><Train /><Mill /><Crane hour={hour} rain={rain} /></>;
}
