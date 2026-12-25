"use client";
import "@/components/city/worldShader";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as T from "three";
import { CaptionBox, captionSheet, letterPaint, roofLetters, solid } from "@/components/Cutaway";
import { Company, outfitFor, type Pose } from "@/components/city/People";
import { Motor, type PaintFinishMode } from "@/game/content/Coachwork";
import { draftSheet } from "@/game/content/draft";
import { getGameCarConfig, type CarVariant } from "@/game/content/cars";
import { fleet, profiles } from "@/game/content/vehicleShapes";
import { LIFT, SWING, type Eye } from "@/ink/build/cutaway";
import { printed } from "@/ink/build/masonry";
import { signMesh } from "@/ink/build/signs";
import { vista } from "@/ink/build/garages";
import { DEEP, HALF, KITS, LOFT, REST, STAGE, pageView, roofOf, sheetFor, workshop, type Kit, type Roof } from "@/ink/build/workshop";
import { NO_POOLS, inked, inkUniforms } from "@/ink/language";
import { InkLamp } from "@/ink/Lamp";
import { Grove } from "@/ink/nature/Grove";
import type { Garage } from "@/lib/city/garages";

/** A garage cut open for the reader, with three cars in it and one of them on the disc. */

/** Which part of the hall a lamp lights: the hall itself, the drawing office, and the counter under it. */
function lampTable(k: Kit, roof: Roof) {
  const wide = 128, data = new Float32Array(wide * 16 * 4), bin = roof.under(0) < 12.4 ? 1.25 : 5 / 3, each = (2 * HALF) / wide;
  const put = (i: number, row: number, v: readonly number[], w = 0) => data.set([v[0]!, v[1]!, v[2]!, w], ((10 + row) * wide + i) * 4);
  for (let r = 0; r < 10; r++) for (let c = 0; c < wide; c++) data[(r * wide + c) * 4] = -HALF + (c + 0.5) * each > LOFT.x ? 1 : r * bin > LOFT.y - 0.1 ? 2 : 3;
  const room = (i: number, at: number[], reach: number, hue: number[], shade: number[], at2: number[], reach2: number, hue2: number[]) => { put(i, 0, at, reach); put(i, 1, hue); put(i, 2, shade); put(i, 3, at2, reach2); put(i, 4, hue2); };
  room(0, k.lamp.at, k.lamp.reach, k.lamp.hue, k.lamp.shade, k.side.at, k.side.reach, k.side.hue);
  room(1, [LOFT.x - 2.4, LOFT.y + 3, 3], 7.2, k.loft.hue, k.loft.shade, [-9.3, LOFT.y + 2.4, 0.7], 4.4, k.loft.hue2);
  room(2, [-8.6, 4.2, 3], 6.4, k.loft.hue.map((v) => v * 0.8), k.loft.shade, k.lamp.at, k.lamp.reach, k.lamp.hue.map((v) => v * 0.7));
  const t = new T.DataTexture(data, wide, 16, T.RGBAFormat, T.FloatType);
  t.minFilter = t.magFilter = T.NearestFilter;
  t.needsUpdate = true;
  return { t, bin };
}

/** Ink pools under a car, where no light gets in. */
const footing = new Map<string, T.ShapeGeometry>();
function pool(w: number, l: number) {
  const key = w.toFixed(2) + l.toFixed(2);
  let g = footing.get(key);
  if (!g) {
    const s = new T.Shape(), r = Math.min(w, l) * 0.55;
    s.moveTo(-w + r, -l).lineTo(w - r, -l).quadraticCurveTo(w, -l, w, -l + r).lineTo(w, l - r).quadraticCurveTo(w, l, w - r, l).lineTo(-w + r, l).quadraticCurveTo(-w, l, -w, l - r).lineTo(-w, -l + r).quadraticCurveTo(-w, -l, -w + r, -l);
    g = new T.ShapeGeometry(s, 5);
    g.rotateX(-Math.PI / 2);
    footing.set(key, g);
  }
  return g;
}
function Footing({ id }: { id: CarVariant }) {
  const [w, l] = profiles[id] as [number, number], ink = useMemo(() => new T.MeshBasicMaterial({ color: "#14141c", transparent: true, opacity: 0.5, depthWrite: false }), []);
  useEffect(() => () => ink.dispose(), [ink]);
  return (
    <group>
      <mesh geometry={pool(w + 0.34, l + 0.26)} material={ink} position-y={0.012} renderOrder={1} />
      <mesh geometry={pool(w - 0.1, l - 0.2)} material={ink} position-y={0.018} renderOrder={1} />
    </group>
  );
}

export function Workshop({ garage, near, slot, colorOf, finish, lights, turn, shown, pick, empty = false, alone = false }: {
  garage: Garage;
  /** The reader has stepped inside. */
  near: boolean;
  slot: number;
  colorOf: (car: CarVariant) => string;
  finish: PaintFinishMode;
  lights: boolean | (() => number);
  /** Leaves the disc free. */
  empty?: boolean;
  /** Nobody else is in the room. */
  alone?: boolean;
  /** Which way the disc should turn to, and which way it stands now. */
  turn: React.RefObject<number>;
  shown: React.RefObject<number>;
  pick: (slot: number) => void;
}) {
  const open = useThree(({ size: { width, height } }) => Math.round((width / height) * (width < 740 ? 1 : 0.7) * 10) / 10), gl = useThree((s) => s.gl);
  const kit = KITS[garage.id]!;
  const made = useMemo(() => {
    const eye = pageView(roofOf(kit.roof), open, SWING, LIFT), scene = workshop(garage, eye), group = new T.Group();
    const parts: T.Mesh[] = [solid(scene.shell, true, false), solid(scene.things, true, true), solid(scene.yard, false, false), solid(scene.near, false, !!kit.sun), solid(scene.far, false, false)];
    if (scene.blind) {
      const m = new T.Mesh(printed(scene.blind), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }));
      m.position.set(...scene.blind.centre);
      m.scale.setScalar(0.01);
      m.castShadow = true;
      parts.push(m);
    }
    group.add(...parts);
    const signs = signMesh(scene.out.signs), disc = solid(scene.disc, true, false);
    if (signs) group.add(signs);
    const apron = solid(scene.apron, true, false);
    group.add(apron);
    // The floor nearest the reader stays in shade. This screen stops the low sun that would
    // reach it from the front, and nothing that falls into the hall.
    if (kit.sun) {
      const tall = (11.7 * kit.from[1]) / kit.from[2], screen = new T.Mesh(new T.PlaneGeometry(9000, tall * 100), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }));
      screen.position.set(0, 0, (DEEP + 12) * 100).sub(new T.Vector3(...scene.apron.centre).multiplyScalar(100)).add(new T.Vector3(0, tall * 50, 0));
      screen.castShadow = true;
      apron.add(screen);
      parts.push(screen);
    }
    const movers = scene.movers.map((m) => {
      const g = new T.Group(), body = solid(m.shape, !!m.indoors, false);
      g.add(body);
      group.add(g);
      parts.push(body);
      return { g, at: m.at, go: m.go };
    });
    return { eye, scene, group, parts, signs, disc, apron, movers, table: lampTable(kit, scene.roof) };
  }, [garage, kit, open]);
  useEffect(() => {
    const u = inkUniforms;
    u.inkRooms.value = made.table.t;
    u.inkHouse.value.set(-HALF, 0, 128 / (2 * HALF), 1 / made.table.bin);
    u.inkDeep.value.set(DEEP + 0.02, LOFT.z);
    if (kit.sun) u.inkInlet.value.setRGB(...kit.sun);
    else u.inkInlet.value.setRGB(0, 0, 0);
    return () => {
      if (u.inkRooms.value === made.table.t) { u.inkRooms.value = NO_POOLS; u.inkHouse.value.set(0, 0, 1, 1); u.inkDeep.value.set(6.21, 999); u.inkInlet.value.setRGB(0, 0, 0); }
      made.table.t.dispose();
      for (const m of [...made.parts, made.disc, made.apron]) m.geometry.dispose();
      made.signs?.geometry.dispose();
    };
  }, [made, kit]);
  // Once the reader is inside, the floor and the lamplight run on past them.
  useEffect(() => {
    made.apron.visible = near;
    inkUniforms.inkDeep.value.x = near ? DEEP + 12 : DEEP + 0.02;
  }, [made, near]);

  const words = useMemo(() => captionSheet([...garage.cars.map((c) => ({ title: getGameCarConfig(c).label, note: "" })), { title: "Drawing office", note: "" }, ...made.scene.notes]), [garage, made]);
  useEffect(() => () => words.map.dispose(), [words]);
  const [over, setOver] = useState<number | null>(null);

  const company = useMemo(() => new Company(true), []);
  const cast = useMemo(() => made.scene.people.map((p, i) => ({ ...p, outfit: outfitFor(garage.id.length * 97 + garage.id.charCodeAt(1) + p.who * 17 + i * 5, p.look), beat: (i * 37) % 11 })), [made, garage]);
  useFrame(({ camera, clock }) => {
    if (!alone) for (const p of cast) company.put(p.x, p.y, p.z, p.yaw, p.size ?? 1, p.outfit, { phase: clock.elapsedTime * 1.4 + p.beat, stride: 0, pose: p.pose as Pose, umbrella: p.umbrella });
    company.flush(camera);
    for (const { g, at, go } of made.movers) {
      const q = go(clock.elapsedTime);
      g.position.set(at[0] + (q.x ?? 0), at[1] + (q.y ?? 0), at[2] + (q.z ?? 0));
      g.rotation.set(q.pitch ?? 0, q.yaw ?? 0, q.roll ?? 0);
      g.scale.setScalar(q.k ?? 1);
    }
  }, 0.4);

  // The sheet on the wall follows the car on the disc.
  const star = garage.cars[slot]!, paint = colorOf(star);
  const sheet = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 940;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return { canvas, map, paint: inked(new T.MeshLambertMaterial({ map }), { indoors: true, true: true, line: 0, stroke: 0 }) };
  }, []);
  useEffect(() => () => { sheet.map.dispose(); sheet.paint.dispose(); }, [sheet]);
  useEffect(() => {
    let live = true;
    void document.fonts.ready.then(() => {
      if (!live) return;
      draftSheet(gl, star, paint, kit.paper, garage.name, fleet.indexOf(star) + 1, sheet.canvas);
      sheet.map.needsUpdate = true;
    });
    return () => void (live = false);
  }, [gl, star, paint, kit, garage, sheet]);

  const disc = useRef<T.Group>(null);
  useFrame((_, dt) => {
    const d = Math.atan2(Math.sin(turn.current - shown.current), Math.cos(turn.current - shown.current));
    shown.current += d * (1 - Math.exp(-dt * 7));
    if (disc.current) disc.current.rotation.y = shown.current;
  });

  const wall = sheetFor(kit.roof), rest = garage.cars.map((_, i) => i).filter((i) => i !== slot), down = useRef<[number, number]>([0, 0]);
  const click = (i: number) => ({
    onPointerDown: (e: ThreeEvent<PointerEvent>) => void (down.current = [e.clientX, e.clientY]),
    onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setOver(i); document.body.style.cursor = "pointer"; },
    onPointerOut: () => { setOver((o) => (o === i ? null : o)); document.body.style.cursor = ""; },
    onClick: (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) < 7) { document.body.style.cursor = ""; pick(i); } },
  });
  return (
    <group>
      <primitive object={made.group} />
      <primitive object={company.group} />
      <Grove garden={made.scene.garden} />
      <Distance garage={garage} eye={made.eye} />
      <HallSign name={garage.name} kit={kit} roof={made.scene.roof} />
      {kit.outside?.map((l, i) => (
        <group key={i} position={l.at}>
          <InkLamp slot={i as 0 | 1} color={l.color} reach={l.reach} power={l.power} />
        </group>
      ))}
      <mesh material={sheet.paint} position={[wall.x, wall.y, wall.z]}>
        <planeGeometry args={[wall.w, wall.h]} />
      </mesh>
      <group ref={disc} position={[STAGE.x, 0, STAGE.z]}>
        <primitive object={made.disc} />
        <group position-y={0.095}>
          {!empty && <Footing id={star} />}
          {!empty && <Motor key={star} id={star} color={paint} finishMode={finish} lightsOn={lights} indoors />}
        </group>
      </group>
      {rest.map((i, k) => {
        const id = garage.cars[i]!, [x, z, yaw] = REST[k]!;
        return (
          <group key={id} position={[x, 0, z]} rotation-y={yaw + Math.PI}>
            <Footing id={id} />
            <Motor id={id} color={colorOf(id)} finishMode={finish} lightsOn={lights && !near} indoors />
            {!near && <Hit id={id} on={click(i)} />}
          </group>
        );
      })}
      {!near && (
        <group position={[STAGE.x, 0, STAGE.z]}>
          <Hit id={star} on={click(slot)} />
        </group>
      )}
      {garage.cars.map((id, i) => {
        const k = rest.indexOf(i), [x, z] = k < 0 ? [STAGE.x, STAGE.z] : REST[k]!;
        return over === i && !near ? <CaptionBox key={id} sheet={words} index={i} x={x - 2.6} y={profiles[id][3]! + 2.1} z={z + 4.4} size={1.3} big lit room={99} /> : null;
      })}
      {!near && <CaptionBox sheet={words} index={3} x={-HALF - 0.35} y={LOFT.y + 0.34} z={DEEP + 0.2} size={0.95} big={false} lit={false} room={99} />}
      {!near && made.scene.notes.map((n, i) => <CaptionBox key={n.title} sheet={words} index={4 + i} x={n.x} y={n.y} z={n.z} size={1.2} big={false} lit={false} room={99} />)}
    </group>
  );
}

/** Something easy to click round a car. */
type Touch = { onPointerDown: (e: ThreeEvent<PointerEvent>) => void; onPointerOver: (e: ThreeEvent<PointerEvent>) => void; onPointerOut: () => void; onClick: (e: ThreeEvent<MouseEvent>) => void };
function Hit({ id, on }: { id: CarVariant; on: Touch }) {
  const [w, l, , h] = profiles[id] as [number, number, number, number];
  return (
    <mesh visible={false} position-y={h / 2} {...on}>
      <boxGeometry args={[w * 2, h, l * 2]} />
    </mesh>
  );
}

function Distance({ garage, eye }: { garage: Garage; eye: Eye }) {
  const made = useMemo(() => ({ geometry: vista(garage.id, eye), paint: inked(new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }), { flat: true, line: 1 }) }), [garage, eye]);
  useEffect(() => () => { made.geometry.dispose(); made.paint.dispose(); }, [made]);
  return <mesh geometry={made.geometry} material={made.paint} frustumCulled={false} />;
}

/** The name stands on the roof in tall letters on an iron frame. */
function HallSign({ name, kit, roof }: { name: string; kit: Kit; roof: Roof }) {
  const made = useMemo(() => {
    const { map, ratio } = roofLetters(name), high = Math.min(3.1, 23 / ratio), wide = high * ratio, foot = roof.top + 0.35;
    const face = letterPaint(map, kit.letters[0], kit.letters[1]), back = letterPaint(map, "#15161d", "#15161d"), g = new T.PlaneGeometry(wide, high);
    const n = Math.max(4, Math.round(wide / 1.9)), box = new T.BoxGeometry(1, 1, 1), posts = new T.InstancedMesh(box, inked(new T.MeshLambertMaterial({ color: "#2f3238" }), { line: 2 }), n * 3 + 4), o = new T.Object3D(), up = new T.Vector3(0, 1, 0);
    let i = 0;
    const bar = (a: T.Vector3, b: T.Vector3, r: number) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(r, a.distanceTo(b), r); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.updateMatrix(); posts.setMatrixAt(i++, o.matrix); };
    const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
    for (let k = 0; k < n; k++) {
      const x = -wide / 2 + 0.3 + ((wide - 0.6) * k) / (n - 1), y = roof.over(x);
      bar(V(x, y, 0), V(x, foot + high * 0.8, 0), 0.1);
      bar(V(x, roof.over(x), -1.7), V(x, foot + high * 0.55, 0), 0.07);
      if (k < n - 1) { const x2 = -wide / 2 + 0.3 + ((wide - 0.6) * (k + 1)) / (n - 1); if (foot - Math.max(y, roof.over(x2)) > 0.9) bar(k % 2 ? V(x, y + 0.2, 0) : V(x, foot, 0), k % 2 ? V(x2, foot, 0) : V(x2, roof.over(x2) + 0.2, 0), 0.05); }
    }
    bar(V(-wide / 2, foot, 0.03), V(wide / 2, foot, 0.03), 0.11);
    bar(V(-wide / 2, foot + high * 0.62, 0.03), V(wide / 2, foot + high * 0.62, 0.03), 0.09);
    posts.count = i;
    posts.frustumCulled = false;
    return { map, high, wide, foot, face, back, g, posts };
  }, [name, kit, roof]);
  useEffect(() => () => { made.map.dispose(); made.face.dispose(); made.back.dispose(); made.g.dispose(); made.posts.geometry.dispose(); (made.posts.material as T.Material).dispose(); made.posts.dispose(); }, [made]);
  return (
    <group position={[0, 0, DEEP - 1.6]}>
      <primitive object={made.posts} />
      <mesh geometry={made.g} material={made.back} position={[0.1, made.foot + made.high / 2 - 0.1, 0.12]} />
      <mesh geometry={made.g} material={made.face} position={[0, made.foot + made.high / 2, 0.24]} />
    </group>
  );
}
