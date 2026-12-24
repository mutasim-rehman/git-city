"use client";
import "@/components/city/worldShader";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import type { CityId } from "@/lib/types";
import { Company, outfitFor, type Pose } from "@/components/city/People";
import { NO_POOLS, inked, inkUniforms } from "@/ink/language";
import { masonry, printed } from "@/ink/build/masonry";
import { DEEP, HIGH } from "@/ink/build/fittings";
import { backdrop } from "@/ink/build/backdrop";
import { BAY, LIFT, RISE, SWING, climb, cutaway, wholeView, type Eye, type Plan, type Scene } from "@/ink/build/cutaway";
import type { Printed } from "@/ink/build/press";
import { signMesh } from "@/ink/build/signs";

/** A house cut open for the reader. Rooms, lamps, people and lettering. */

export function solid(p: Printed, indoors: boolean, cast: boolean) {
  const m = new T.Mesh(printed(p), masonry(false, indoors));
  m.position.set(...p.centre);
  m.scale.setScalar(0.01);
  m.castShadow = cast;
  m.receiveShadow = true;
  m.updateMatrix();
  m.matrixAutoUpdate = false;
  return m;
}
/** A small table the shaders read: which room a point is in, then the lamps of each room. */
function lampTable(plan: Plan, glows: Scene["glows"]) {
  const wide = 128, data = new Float32Array(wide * 16 * 4), put = (i: number, k: number, v: readonly number[], w = 0) => data.set([v[0]!, v[1]!, v[2]!, w], ((10 + k) * wide + i) * 4);
  const each = plan.width / wide, left = -plan.width / 2;
  glows.forEach((g, i) => {
    for (let c = 0; c < wide; c++) if (left + (c + 1) * each > g.from + 0.01 && left + c * each < g.to - 0.01) data[(g.storey * wide + c) * 4] = i + 1;
    put(i, 0, [g.x + g.at[0], g.y + g.at[1], g.at[2]], g.reach);
    put(i, 1, g.hue);
    put(i, 2, g.shade);
    put(i, 3, [g.x + g.at2[0], g.y + g.at2[1], g.at2[2]], g.reach2);
    put(i, 4, g.hue2);
  });
  const t = new T.DataTexture(data, wide, 16, T.RGBAFormat, T.FloatType);
  t.minFilter = t.magFilter = T.NearestFilter;
  t.needsUpdate = true;
  return t;
}

export type Caption = { title: string; note: string };
/** The roof sign starts above the stair head. */
const LETTERS = 3.45;
const font = (name: string) => (typeof window === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue(name).trim()) || "Georgia, serif";
/** Caption boxes, lettered on one sheet. Each strip is 1024 by 128 and is as wide as its words. */
export function captionSheet(captions: Caption[]) {
  const W = 1024, H = 128, canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H * captions.length;
  const c = canvas.getContext("2d")!, display = font("--font-display"), plain = font("--font-geist-sans");
  c.textBaseline = "middle";
  const wide = captions.map(({ title, note }, i) => {
    const y = i * H, text = title.toUpperCase();
    let size = 60;
    const small = () => { c.font = `800 42px ${plain}`; return note ? c.measureText(note).width + 26 : 0; };
    const big = () => { c.font = `800 ${size}px ${display}`; return c.measureText(text).width; };
    while (big() + small() + 76 > W && size > 30) size -= 2;
    const w = Math.min(W - 10, big() + small() + 62);
    c.fillStyle = "#14151b";
    c.fillRect(8, y + 16, w, H - 16);
    c.fillRect(0, y, w, H - 14);
    c.fillStyle = "#f6e7c6";
    c.fillRect(7, y + 7, w - 14, H - 28);
    c.fillStyle = "#1b1c22";
    c.font = `800 ${size}px ${display}`;
    c.fillText(text, 30, y + 60, W - 60);
    const at = 30 + Math.min(c.measureText(text).width, W - 60) + 22;
    c.fillStyle = "#a3342f";
    c.font = `800 42px ${plain}`;
    if (note) c.fillText(note, at, y + 63, W - at - 12);
    return w + 8;
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, wide, W, H, height: canvas.height };
}
/** The name stands on the roof in lit letters, like an old hotel. */
export function roofLetters(name: string) {
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!, H = 220, face = `900 168px ${font("--font-display")}`;
  c.font = face;
  const w = Math.ceil(c.measureText(name).width) + 60;
  canvas.width = w;
  canvas.height = H;
  c.font = face;
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = 16;
  c.strokeStyle = c.fillStyle = "#fff";
  c.strokeText(name, 30, H / 2);
  c.fillText(name, 30, H / 2);
  // Red holds the whole letter, green only its face.
  const all = c.getImageData(0, 0, w, H);
  c.clearRect(0, 0, w, H);
  c.fillText(name, 30, H / 2);
  const inner = c.getImageData(0, 0, w, H);
  for (let i = 0; i < all.data.length; i += 4) { const a = all.data[i + 3]!, b = inner.data[i + 3]!; all.data.set([a, b, 0, 255], i); }
  c.putImageData(all, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.NoColorSpace;
  map.anisotropy = 4;
  return { map, ratio: w / H };
}
export function letterPaint(map: T.Texture, face: string, rim: string) {
  const m = inked(new T.MeshBasicMaterial({ map, side: T.DoubleSide }), { flat: true, line: 2 });
  const a = new T.Color(face), b = new T.Color(rim);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.faceInk = { value: a };
    shader.uniforms.rimInk = { value: b };
    shader.fragmentShader = ("uniform vec3 faceInk,rimInk;\n" + shader.fragmentShader).replace("#include <map_fragment>", "vec2 cut_=texture2D(map,vMapUv).rg;if(cut_.r<.5)discard;diffuseColor.rgb=mix(rimInk,faceInk,smoothstep(.35,.65,cut_.g));");
  };
  m.customProgramCacheKey = () => "roof-letters";
  return m;
}

export function Cutaway({ plan, city, name, seed, commits, captions, chosen, choose, near }: {
  plan: Plan; city: CityId; name: string; seed: number; commits: number; captions: Caption[];
  chosen: number | null; choose: (project: number | null) => void;
  /** Which room the reader is in, if any. */
  near: boolean;
}) {
  // The page is composed for the shape of the screen, to the nearest tenth.
  const open = useThree(({ size: { width, height } }) => Math.round((width / height) * (width < 740 ? 1 : 0.7) * 10) / 10);
  const eye = useMemo(() => wholeView(plan, open, SWING, LIFT), [plan, open]);
  const scene = useMemo(() => cutaway(plan, city, seed, commits, eye), [plan, city, seed, commits, eye]);
  const set = useMemo(() => {
    const group = new T.Group(), parts = [solid(scene.shell, true, false), solid(scene.things, true, true), solid(scene.yard, false, false), solid(scene.near, false, false), solid(scene.far, false, false)];
    group.add(...parts);
    const signs = signMesh(scene.out.signs);
    if (signs) group.add(signs);
    return { group, parts, signs, table: lampTable(plan, scene.glows) };
  }, [scene, plan]);
  useEffect(() => {
    const u = inkUniforms;
    u.inkRooms.value = set.table;
    u.inkHouse.value.set(-plan.width / 2, 0, 128 / plan.width, 1 / RISE);
    return () => {
      if (u.inkRooms.value === set.table) { u.inkRooms.value = NO_POOLS; u.inkHouse.value.set(0, 0, 1, 1); }
      set.table.dispose();
      for (const m of set.parts) m.geometry.dispose();
      set.signs?.geometry.dispose();
    };
  }, [set, plan]);
  const words = useMemo(() => captionSheet([...captions, ...scene.notes]), [captions, scene]);
  useEffect(() => () => words.map.dispose(), [words]);
  const [over, setOver] = useState<number | null>(null);

  const company = useMemo(() => new Company(true), []);
  const cast = useMemo(() => scene.people.map((p, i) => ({ ...p, outfit: outfitFor(p.who === 0 ? seed : seed * 3 + p.who * 17 + i * 5 + 1, p.look), beat: ((seed + i * 37) % 97) / 9 })), [scene, seed]);
  const walker = useMemo(() => outfitFor(seed * 7 + 3), [seed]);
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    for (const p of cast) company.put(p.x, p.y, p.z, p.yaw, p.size ?? 1, p.outfit, { phase: t * 1.4 + p.beat, stride: 0, pose: p.pose as Pose });
    // One neighbour forever on the way up, or down again.
    const flights = plan.rows * 2, k = (t * 0.24) % (flights * 2), up = k < flights, [x, y, z, yaw] = climb(plan, Math.min(flights - 0.001, up ? k : flights * 2 - k));
    company.put(x, y, z, up ? yaw : yaw + Math.PI, 0.96, walker, { phase: t * 5.2, stride: 0.75, pose: 0 });
    company.flush(camera);
  }, 0.4);

  const down = useRef<[number, number]>([0, 0]);
  return (
    <group>
      <primitive object={set.group} />
      <primitive object={company.group} />
      <Distance city={city} eye={eye} seed={seed} />
      <RoofSign name={"@" + name} plan={plan} />
      {scene.notes.map((n, i) => (
        <CaptionBox key={n.title} sheet={words} index={captions.length + i} x={n.x} y={n.y} z={n.z} size={0.92} big={false} lit={false} room={99} />
      ))}
      {plan.cells.map((c, i) => (
        <group key={i} position={[c.x, c.y, 0]}>
          <CaptionBox sheet={words} index={i} x={-c.half - 0.2} y={HIGH + 0.24} big={!near} lit={over === i} room={c.half * 2 + 0.3} />
          <mesh
            visible={false}
            position={[0, HIGH / 2, chosen === null ? DEEP : 0.2]}
            onPointerDown={(e) => (down.current = [e.clientX, e.clientY])}
            onPointerOver={(e) => { e.stopPropagation(); setOver(i); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { setOver((o) => (o === i ? null : o)); document.body.style.cursor = ""; }}
            onClick={(e) => {
              e.stopPropagation();
              if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) < 7) choose(c.project);
            }}
          >
            <planeGeometry args={[c.half * 2, HIGH]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function CaptionBox({ sheet, index, x, y, z = DEEP + 0.2, size = 0.8, big, lit, room }: { sheet: ReturnType<typeof captionSheet>; index: number; x: number; y: number; z?: number; size?: number; big: boolean; lit: boolean; room: number }) {
  const mesh = useRef<T.Mesh>(null);
  const { geometry, paint, wide } = useMemo(() => {
    const w = sheet.wide[index]!, high = 0.86, wide = (w / sheet.H) * high, g = new T.PlaneGeometry(wide, high), v1 = 1 - (index * sheet.H) / sheet.height, v0 = 1 - ((index + 1) * sheet.H) / sheet.height, u = w / sheet.W;
    g.translate(wide / 2, -high / 2, 0);
    g.setAttribute("uv", new T.Float32BufferAttribute([0, v1, u, v1, 0, v0, u, v0], 2));
    return { geometry: g, paint: inked(new T.MeshBasicMaterial({ map: sheet.map, alphaTest: 0.5 }), { flat: true, line: 0 }), wide };
  }, [sheet, index]);
  useEffect(() => () => { geometry.dispose(); paint.dispose(); }, [geometry, paint]);
  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    // Seen from across the street the lettering grows, but never wider than its panel.
    const want = Math.min(big ? 1.42 : size, room / wide), k = m.scale.x + (want - m.scale.x) * (1 - Math.exp(-dt * 5));
    m.scale.setScalar(k);
    paint.color.set(lit ? "#ffd27a" : "#ffffff");
  });
  return <mesh ref={mesh} geometry={geometry} material={paint} position={[x, y, z]} />;
}

/** Moon, hills, sea: flat painted scenery a long way behind the house. */
function Distance({ city, eye, seed }: { city: CityId; eye: Eye; seed: number }) {
  const made = useMemo(() => {
    const { geometry, moon } = backdrop(city, eye, seed), paint = inked(new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }), { flat: true, line: 1 });
    // Two rings of lighter air round the moon.
    const air = new T.MeshBasicMaterial({ color: "#ffdca0", transparent: true, opacity: 0.065, fog: false, depthWrite: false }), a = moon.u + eye.turn, far = 424, at = new T.Vector3(eye.x + far * Math.sin(a), eye.y + far * (moon.v + eye.tilt), eye.z - far * Math.cos(a));
    return { geometry, paint, air, at, rings: [1.7, 2.7].map((k) => new T.CircleGeometry(moon.r * far * k, 56)) };
  }, [city, eye, seed]);
  useEffect(() => () => { made.geometry.dispose(); made.paint.dispose(); made.air.dispose(); for (const r of made.rings) r.dispose(); }, [made]);
  return (
    <group>
      <mesh geometry={made.geometry} material={made.paint} frustumCulled={false} />
      {made.rings.map((r, i) => (
        <mesh key={i} geometry={r} material={made.air} position={made.at} renderOrder={1001 + i} onUpdate={(m) => m.lookAt(eye.x, eye.y, eye.z)} />
      ))}
    </group>
  );
}

function RoofSign({ name, plan }: { name: string; plan: Plan }) {
  const made = useMemo(() => {
    const { map, ratio } = roofLetters(name), most = plan.width * 0.54, high = Math.min(2.8, most / ratio), wide = high * ratio;
    const face = letterPaint(map, "#ffd089", "#c2352f"), back = letterPaint(map, "#15161d", "#15161d"), g = new T.PlaneGeometry(wide, high);
    return { map, high, wide, face, back, g };
  }, [name, plan.width]);
  useEffect(() => () => { made.map.dispose(); made.face.dispose(); made.back.dispose(); made.g.dispose(); }, [made]);
  const posts = useMemo(() => {
    const n = Math.max(3, Math.round(made.wide / 1.7)), g = new T.BoxGeometry(1, 1, 1), m = new T.InstancedMesh(g, inked(new T.MeshLambertMaterial({ color: "#2f3238" }), { line: 2 }), n * 3 + 2), o = new T.Object3D();
    let i = 0;
    const bar = (a: T.Vector3, b: T.Vector3, r: number) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.scale.set(r, a.distanceTo(b), r); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.updateMatrix(); m.setMatrixAt(i++, o.matrix); };
    const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), lift = LETTERS;
    // No post in front of the door to the roof.
    const door = (x: number) => x > plan.stair && x < plan.stair + BAY - 0.7;
    for (let k = 0; k < n; k++) { const x = -made.wide / 2 + 0.3 + ((made.wide - 0.6) * k) / (n - 1); bar(V(x, door(x) ? lift - 0.1 : 0, -0.1), V(x, lift + made.high * 0.8, -0.1), 0.09); if (!door(x)) bar(V(x, 0, -1.4), V(x, lift + made.high * 0.6, -0.1), 0.07); if (k < n - 1) { const x2 = -made.wide / 2 + 0.3 + ((made.wide - 0.6) * (k + 1)) / (n - 1); if (!door(x) && !door(x2)) bar(V(x, k % 2 ? 1.2 : lift, -0.1), V(x2, k % 2 ? lift : 1.2, -0.1), 0.045); } }
    bar(V(-made.wide / 2, lift, -0.06), V(made.wide / 2, lift, -0.06), 0.1); bar(V(-made.wide / 2, lift + made.high * 0.62, -0.06), V(made.wide / 2, lift + made.high * 0.62, -0.06), 0.08);
    m.count = i;
    m.frustumCulled = false;
    return m;
  }, [made, plan]);
  useEffect(() => () => { posts.geometry.dispose(); (posts.material as T.Material).dispose(); posts.dispose(); }, [posts]);
  return (
    <group position={[0, plan.height, 3.75]}>
      <primitive object={posts} />
      <mesh geometry={made.g} material={made.back} position={[0.1, LETTERS + made.high / 2 - 0.1, 0.02]} />
      <mesh geometry={made.g} material={made.face} position={[0, LETTERS + made.high / 2, 0.14]} />
    </group>
  );
}
