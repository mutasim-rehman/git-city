import { foliage } from "@/ink/nature/foliage";
import { leafOf } from "@/ink/nature/garden";
import { Calder } from "@/components/city/Calder";
import { prepareTerrain } from "@/components/city/terrainCache";
import { ground as landAt, openLand, type Space } from "@/game/airspace";
import { nearestNetworkRoad } from "@/lib/city/roadNetwork";
import { GIANTS, LOW, plantShape, sizes, SPECIES, SPREAD, type Species } from "@/ink/nature/trees";
import { seconds } from "@/components/city/Surfaces";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as T from "three";
import { seen } from "@/ink/palette";
import { inked, inkUniforms } from "@/ink/language";
import { INSIDES } from "@/lib/city/genesis/inside";
import { ROWS, draw as drawInside, lightOf } from "@/ink/build/genesis/inside";
import { masonry, printed, solid } from "@/ink/build/masonry";
import { cutShapes, propNames } from "@/components/city/propModels";
import { M, Press } from "@/ink/build/press";
import { extras, facade, look, type Named } from "@/ink/build/facade";
import type { Air } from "@/ink/chapters";
import { tile, type Lot } from "@/ink/build/tile";
import { parcels } from "@/lib/city/sound";
import { drawGround } from "@/ink/build/works";
import { shine } from "@/ink/lamplight";
import { MURALS, mural } from "@/ink/build/murals";
import { signMesh } from "@/ink/build/signs";
import { build, cells as squares } from "@/ink/build/city";
import { landmarks } from "@/ink/build/landmarks";
import { dressing } from "@/lib/city/dressing";
import { useFrame } from "@react-three/fiber";
import { fleet } from "@/game/content/vehicleShapes";
import { Motor } from "@/game/content/Coachwork";
import { buildBus, buildLorry, buildMotorbike, buildRickshaw } from "@/game/content/vehicles/painted";
import { coachMaterial } from "@/game/content/coachInk";
import { TyreTrail } from "@/components/city/TyreTrail";
import { bystanders, gait, LOOKS, outfitFor, people, People, type Pose } from "@/components/city/People";
import { Train } from "@/components/city/PlaceLife";
import { Harbour, Traffic } from "@/components/city/Harbour";
import { DRAW } from "@/ink/build/places";
import { footing } from "@/ink/build/places/kit";
import { HOMES } from "@/ink/build/genesis";
import { GROUNDS, PAD, RESIDENCES } from "@/lib/city/genesis";
import { PLACES } from "@/lib/city/places";
import { WORLD_DESTINATIONS } from "@/lib/city/landUse";
import { Grove } from "@/ink/nature/Grove";
import { sow, type Garden } from "@/ink/nature/garden";
import { register } from "@/components/city/People";
import { model as propModel } from "@/components/city/propModels";
import { parkedModels } from "@/game/content/Coachwork";
import { paints } from "@/game/content/Coachwork";
import { sharedCoach } from "@/game/content/vehicleBuilder";
import { profiles } from "@/game/content/vehicleShapes";
import { GARAGES, garageById, garageExit, garagePoint } from "@/lib/city/garages";
import { isDrawn } from "@/lib/city/garageWalls";
import { board } from "@/ink/build/places/kit";
import { STREET } from "@/ink/build/garages/street";

type Scene = (p: { air: Air }) => ReactNode;
const group = (make: (g: T.Group) => void) => { const g = new T.Group(); make(g); return g; };
const mesh = (p: Press) => {
  const m = solid(p.done());
  m.castShadow = m.receiveShadow = true;
  Object.assign(window, { __count: { points: p.n, faces: p.f } });
  return m;
};
function ground(p: Press) {
  p.ink(seen("#837679"), M.road).slab(-10, 10, -260, 60, 0);
  for (const s of [-1, 1]) {
    p.ink(seen("#d9a68c"), M.paving).slab(s < 0 ? -17.2 : 10.4, s < 0 ? -10.4 : 17.2, -260, 60, 0.2);
    p.ink(seen("#cbb7a0"), M.block).box(s < 0 ? -10.4 : 10, s < 0 ? -10 : 10.4, 0, 0.22, -260, 60, "");
  }
}

/** One facade, close up. */
function Front() {
  const g = useMemo(() => group((g) => {
    const p = new Press(), q = new URLSearchParams(location.search), kind = (q.get("look") ?? "brick") as Named, seed = Number(q.get("seed") ?? 3);
    p.ink(seen("#d9a68c"), M.paving).slab(-40, 40, 0, 12, 0);
    facade(p, Number(q.get("w") ?? 25), { look: look(kind, seed), storeys: Number(q.get("n") ?? 4), seed, street: q.get("lane") !== "1", detail: Number(q.get("d") ?? 2) as 2 }, extras());
    g.add(mesh(p));
  }), []);
  return <primitive object={g} />;
}

/** A whole street of different houses. */
function Street() {
  const g = useMemo(() => group((g) => {
    const p = new Press(), kinds: Named[] = ["brick", "haveli", "mall", "brick", "saddar", "deco", "brick", "studio", "haveli", "mall"];
    ground(p);
    for (const s of [-1, 1]) {
      let z = 20;
      for (let i = 0; i < 12; i++) {
        const W = [15, 20, 25, 15, 20][(i * 3 + (s > 0 ? 2 : 0)) % 5]!, seed = i * 11 + (s > 0 ? 5 : 0);
        p.at(s * 17, 0, z - W / 2, -s * Math.PI / 2, () => facade(p, W, { look: look(kinds[(i * 3 + (s > 0 ? 4 : 0)) % kinds.length]!, seed), storeys: 3 + (seed * 7) % 3, seed, street: true, detail: i < 6 ? 2 : 0 }, extras()));
        z -= W + 0.2;
      }
    }
    g.add(mesh(p));
  }), []);
  return <primitive object={g} />;
}

/** Plain solids: does the language compile and do its tones read? */
function Solids() {
  const parts = useMemo(() => group((g) => {
    const add = (geo: T.BufferGeometry, color: string, x: number, y: number, z: number, m: T.Material = inked(new T.MeshLambertMaterial({ color: seen(color) }), { true: true })) => {
      const o = new T.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    };
    add(new T.BoxGeometry(60, 1, 60), "#837679", 0, -0.5, 0);
    add(new T.BoxGeometry(6, 9, 6), "#d37b5d", -9, 4.5, -8);
    add(new T.BoxGeometry(6, 14, 6), "#3e8c82", 0, 7, -12);
    add(new T.BoxGeometry(6, 6, 6), "#e5b56a", 9, 3, -8);
    add(new T.SphereGeometry(2.4, 32, 24), "#c93c3e", -4, 2.4, 0);
    add(new T.CylinderGeometry(1, 1, 7, 28), "#f5e3bf", 2, 3.5, 0);
    add(new T.SphereGeometry(1.6, 32, 24), "#e9ae3c", 3, 1.6, 6, new T.MeshPhysicalMaterial({ color: "#e9ae3c", roughness: 0.3, clearcoat: 1 }));
  }), []);
  return <primitive object={parts} />;
}

/** The game's own plots, built tile by tile. */
function City() {
  const g = useMemo(() => group((g) => {
    const q = new URLSearchParams(location.search), city = q.get("city") ?? "islamabad", [cx, cz] = (q.get("at") ?? "0,-560").split(",").map(Number) as [number, number], reach = Number(q.get("near") ?? 200);
    const cells = new Map<string, Lot[]>();
    parcels().forEach((l, i) => {
      const key = Math.floor(l.x / 144) + "," + Math.floor(l.z / 144);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push({ id: city + "-address-" + i, x: l.x, z: l.z, width: l.width, depth: l.depth, floors: l.floors, sectorId: l.id, architecture: l.kind as Lot["architecture"] });
    });
    let points = 0, faces = 0, near = 0, ms = performance.now(), most = 0;
    for (const lots of cells.values()) {
      const d = Math.hypot(lots[0]!.x - cx, lots[0]!.z - cz), t = tile(lots, d < reach ? 2 : d < reach + 150 ? 1 : 0);
      points += t.solid.position.length / 4; faces += t.solid.index.length / 3; if (d < reach) near++;
      most = Math.max(most, t.solid.position.length / 4);
      g.add(solid(t.solid)); if (t.high) { g.add(solid(t.high, false)); points += t.high.position.length / 4; faces += t.high.index.length / 3; }
    }
    Object.assign(window, { __count: { points, faces, near, tiles: cells.size, most, ms: Math.round(performance.now() - ms) } });
    const road = new T.Mesh(new T.PlaneGeometry(3400, 2700, 120, 100).rotateX(-Math.PI / 2), inked(new T.MeshLambertMaterial({ color: seen("#837679") }), { true: true, line: 1 }));
    road.receiveShadow = true; road.position.y = -0.02; g.add(road);
  }), []);
  return <primitive object={g} />;
}

/** Streets, quays, bridges, landmarks and houses together. ?near=0 leaves the houses out. */
function World() {
  const g = useMemo(() => group((g) => {
    const q = new URLSearchParams(location.search), city = q.get("city") ?? "islamabad", [cx, cz] = (q.get("at") ?? "0,-200").split(",").map(Number) as [number, number], reach = Number(q.get("near") ?? 60);
    let from = performance.now();
    const made = drawGround(), ms = Math.round(performance.now() - from);
    for (const p of made.flat) g.add(solid(p, false));
    for (const p of made.tall) g.add(solid(p, true));
    for (const p of made.rails) g.add(solid(p, false, true));
    shine("works", [...made.flat, ...made.tall].flatMap((p) => p.lamps));
    const sum = (l: { index: ArrayLike<number> }[]) => l.reduce((n, p) => n + p.index.length / 3, 0);
    from = performance.now();
    let faces = 0;
    if (reach) {
      const lots = parcels().map((l, i) => ({ id: city + "-address-" + i, x: l.x, z: l.z, width: l.width, depth: l.depth, floors: l.floors, sectorId: l.id, architecture: l.kind as Lot["architecture"] }));
      for (const c of squares(lots)) {
        const d = Math.hypot(Math.max(0, Math.abs(c.x - cx) - 72), Math.max(0, Math.abs(c.z - cz) - 72)), b = build(c, d < reach ? 2 : d < reach + 160 ? 1 : 0);
        g.add(solid(b.solid, d < 260)); shine("square " + c.key, b.solid.lamps); faces += b.solid.index.length / 3;
        if (b.high) { g.add(solid(b.high, false)); faces += b.high.index.length / 3; }
      }
    }
    Object.assign(window, { __count: { ground: ms, flat: sum(made.flat), tall: sum(made.tall), rails: sum(made.rails), sheets: made.flat.length + made.tall.length + made.rails.length, city: Math.round(performance.now() - from), faces } });
    const water = new T.Mesh(new T.PlaneGeometry(9000, 9000, 160, 160).rotateX(-Math.PI / 2), inked(new T.MeshLambertMaterial({ color: seen("#0a7896") }), { true: true, line: 1 }));
    water.position.y = -7; g.add(water);
  }), []);
  return <primitive object={g} />;
}

/** Every street prop on a grid, all facing the camera. */
function Props() {
  const g = useMemo(() => group((g) => {
    const cut = cutShapes(), m = masonry();
    cut.forEach((geo, i) => { const o = new T.Mesh(geo, m); o.position.set((i % 9) * 5.2 - 20.8, 0.1, -Math.floor(i / 9) * 7); o.castShadow = o.receiveShadow = true; g.add(o); });
    const p = new Press(); p.ink(seen("#d9a68c"), M.paving).slab(-34, 34, -40, 14, 0.1); g.add(mesh(p));
    Object.assign(window, { __count: { shapes: cut.length, faces: cut.map((c, i) => [Object.keys(propNames)[i], c.index!.count / 3]).filter(([, n]) => (n as number) > 700) } });
  }), []);
  return <primitive object={g} />;
}

/** Everyone who lives here: standing, walking, then each pose, then a crowd. `turn` faces them away. */
function Cast() {
  const floor = useMemo(() => group((g) => {
    const p = new Press();
    p.ink(seen("#d9a68c"), M.paving).slab(-24, 24, -40, 12, 0);
    g.add(mesh(p));
  }), []);
  const q = useMemo(() => new URLSearchParams(location.search), []), turn = Number(q.get("turn") ?? 0), hold = q.has("hold") ? Number(q.get("hold")) : null;
  useFrame(({ clock }) => {
    const t = hold ?? clock.elapsedTime, live = window as unknown as { __turn?: number };
    const yaw = live.__turn ?? turn;
    LOOKS.forEach((l, i) => {
      const x = (i - (LOOKS.length - 1) / 2) * 1.7;
      people.put(x, 0, 0, yaw, 1, outfitFor(i * 7 + 3, l === "courier" || l === "courierCap" ? undefined : l).look === l ? outfitFor(i * 7 + 3, l) : { ...outfitFor(i + 3, "kameez"), look: l, top: "#2f6b6f", bottom: "#4b3528", accent: "#d9962e", trim: "#8a6a48" }, { phase: t * 1.2 + i * 2, stride: 0 });
      const speed = i % 4 === 3 ? 5.5 : 1.9, step = gait(speed);
      people.put(x, 0, -3.4, yaw + 0.9, 1, outfitFor(i * 13 + 5, l === "courier" || l === "courierCap" ? "kameez" : l), { phase: t * step.turn + i * 0.7, stride: step.stride });
    });
    for (let i = 0; i < 9; i++) people.put((i - 4) * 1.9, 0, -7, yaw + 0.35, 1, outfitFor(i * 3 + 2), { phase: t * 1.3 + i * 3, stride: 0, pose: i as Pose });
    people.put(9.6, 0, -7, yaw + 0.35, 1, outfitFor(77), { phase: t * 1.3, stride: 0, umbrella: true });
    for (let i = 0; i < 70; i++) people.put(((i * 7.31) % 26) - 13, 0, -12 - ((i * 3.77) % 26), i * 2.4, 1, outfitFor(i + 100), { phase: t * 2 + i, stride: i % 3 ? 0.7 : 0 });
  });
  return <><primitive object={floor} /><People /></>;
}

/** Every car the player can own, then the working vehicles. ?car=cm1 shows one alone. */
function Cars() {
  const floor = useMemo(() => group((g) => {
    const p = new Press();
    p.ink(seen("#8f8790"), M.road).slab(-60, 60, -60, 60, 0);
    g.add(mesh(p));
  }), []);
  const q = useMemo(() => new URLSearchParams(location.search), []), only = q.get("car");
  const motion = useRef({ speed: Number(q.get("speed") ?? 0), steer: Number(q.get("steer") ?? 0), spinning: 0, locked: false });
  const list = only ? [only as (typeof fleet)[number]] : (["cm1", "cm3", "cm5", "cm4", "cm7", "cm6"] as const);
  const working = useMemo(() => only ? [] : [buildRickshaw(0), buildRickshaw(1), buildLorry(0), buildLorry(1, 1), buildBus(), buildMotorbike(0)], [only]);
  useFrame(({ clock }) => {
    if (only) return;
    const t = clock.elapsedTime;
    people.put(-16 + 5 * 6.4, 0.76, -16.3, Math.PI, 0.92, outfitFor(3, "kameez"), { phase: t, stride: 0, pose: 9 });
    people.put(-16 + 5 * 6.4 - 0.1, 0.8, -17.02, -Math.PI / 2 + Math.PI, 0.92, outfitFor(5, "dupatta"), { phase: t, stride: 0, pose: 1 });
    people.put(-16, 0.44, -15.58, 0, 0.92, outfitFor(8, "kameez"), { phase: t, stride: 0, pose: 10 });
  });
  return <>
    <primitive object={floor} />
    {list.map((id, i) => <group key={id} position={[(i - (list.length - 1) / 2) * 6.2, 0, 0]} rotation-y={Number(q.get("turn") ?? 0)}><Motor id={id} motion={motion} damage={Number(q.get("damage") ?? 0)} color={q.get("paint") ? "#" + q.get("paint") : undefined} /></group>)}
    {!only && working.map((g, i) => <mesh key={i} geometry={g} material={coachMaterial()} position={[-16 + i * 6.4, 0, -16]} rotation-y={i === 0 ? Math.PI : 0} castShadow receiveShadow />)}
    {only && motion.current.speed > 0 && <TyreTrail game={{ state: { player: { vehicle: { position: { x: 0, z: 0 }, velocity: { x: 0, z: 200 }, yaw: 0 } } }, vehicle: { traction: 1, slide: Number(q.get("slide") ?? 0), spinning: 0, airborne: false } } as never} />}
    <People />
  </>;
}
/** Every plant at close, middle and far detail. `&kind=shade` shows a stand of one. */
function Trees() {
  const g = useMemo(() => group((g) => {
    const q = new URLSearchParams(location.search), only = q.get("kind") as Species | null, o = new T.Object3D(), c = new T.Color();
    const p = new Press(); p.ink(seen("#8b8f42"), M.lawn).slab(-110, 110, -150, 60, 0); g.add(mesh(p));
    const put = (kind: Species, level: number, spots: [number, number, number][]) => {
      const kit = foliage(LOW.has(kind), GIANTS.has(kind)), m = new T.InstancedMesh(plantShape(kind)[level]!, kit.leaf, spots.length);
      spots.forEach(([x, z, h], i) => { o.position.set(x, 0, z); o.rotation.y = i * 2.1 + x; const w = GIANTS.has(kind) || kind === "fern" ? h * SPREAD[kind] : kind === "banyan" ? h * 1.25 : kind === "palm" || kind === "chir" ? h * 0.9 : h; o.scale.set(w, h, w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(leafOf(kind, (i * 0.37 + 0.1) % 1))); });
      m.customDepthMaterial = kit.cast; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m);
    };
    const tall = (k: Species) => (GIANTS.has(k) ? 48 : LOW.has(k) ? 1.7 : k === "banyan" ? 17 : k === "bougain" ? 7 : k === "palm" || k === "chir" || k === "deodar" || k === "poplar" ? 19 : k === "cypress" ? 14 : 13);
    if (only) { const h = tall(only), s = LOW.has(only) ? 2.6 : h * 0.95; for (let l = 0; l < 3; l++) put(only, l, Array.from({ length: 10 }, (_, i) => [(i - 4.5) * s + 3 * Math.sin(i * 7), -l * h * 1.6 + 3 * Math.cos(i * 5), h * (0.8 + 0.35 * Math.abs(Math.sin(i * 3)))])); }
    else for (let l = 0; l < 3; l++) { let x = -100; for (const k of SPECIES) { const h = tall(k), w = LOW.has(k) ? 4 : h * (k === "banyan" ? 1.25 : k === "cypress" || k === "poplar" || k === "deodar" || k === "chir" ? 0.62 : 0.92); x += w / 2; put(k, l, [[x, -l * 34, h]]); x += w / 2 + 1; } }
    Object.assign(window, { __count: sizes() });
  }), []);
  useFrame(({ clock }) => { seconds.value = clock.elapsedTime; for (let i = 0; i < 5; i++) people.put(-60 + i * 24, 0, 6, i, 1, outfitFor(i * 3 + 2, "kameez"), { phase: i, stride: 0 }); });
  return <><primitive object={g} /><People /></>;
}
/** The country outside the city, on its own. &city=1 adds the streets and quays. */
function Hills() {
  const [ready, set] = useState(false), space = useMemo(() => ({ add: () => () => {}, physical: { add: () => () => {} } }) as unknown as Space, []), plots = useMemo(() => [], []);
  const floor = useMemo(() => group((g) => { if (!new URLSearchParams(location.search).has("city")) return; const made = drawGround(); shine("works", [...made.flat, ...made.tall].flatMap((p) => p.lamps)); for (const p of [...made.flat, ...made.tall]) g.add(solid(p, false)); }), []);
  useEffect(() => { const t = performance.now(); void prepareTerrain(() => {}).then(() => { Object.assign(window, { __count: { ms: Math.round(performance.now() - t) }, __ready: true }); set(true); }); }, []);
  useFrame(({ clock }) => { seconds.value = clock.elapsedTime; });
  const lively = useMemo(() => new URLSearchParams(location.search).has("city"), []);
  return <>{ready && <Calder space={space} plots={plots} />}<primitive object={floor} />{ready && new URLSearchParams(location.search).has("estate") && <Estate />}{lively && <><Harbour /><Traffic mask={127} quarters={7} /><Standing /><People /></>}</>;
}
/** Everything built on Genesis Heights: homes, roads and stopping places, with their people, cars and lamps. ?estate=1&at=x,z&near=90 is the part drawn in full. */
function Estate() {
  const g = useMemo(() => group((g) => {
    const q = new URLSearchParams(location.search), [cx, cz] = (q.get("at") ?? "1900,-150").split(",").map(Number) as [number, number], near = Number(q.get("near") ?? 90), sum = [0, 0, 0], here = (x: number, z: number) => x > 1600 && x < 2430 && z > -520 && z < 340;
    const cut = cutShapes(), m = masonry(), cars = parkedModels(), about = dressing(() => true, landAt);
    for (const [i, l] of landmarks().entries()) {
      if (!here(l.x, l.z)) continue;
      const p = new Press(), high = new Press(), out = extras(), r = Math.hypot(l.x - cx, l.z - cz), d = r < near ? 2 : r < near + 215 ? 1 : 0;
      try { l.draw(p, high, d, out); } catch (e) { console.log("cannot draw", l.name, String(e)); continue; }
      sum[d]! += p.f + high.f;
      if (p.n) { const a = p.done(); g.add(solid(a, r < 330)); shine("estate " + i, a.lamps); }
      if (high.n) g.add(solid(high.done(), false));
      const signs = signMesh(out.signs); if (signs) g.add(signs);
      if (out.people.length) register("estate " + i, out.people);
    }
    for (const o of about.props) if (here(o.x, o.z)) for (const part of propModel(o.kind, o.seed).parts) { const e = new T.Mesh(cut[part.shape]!, m); e.matrixAutoUpdate = false; e.matrix.makeRotationY(o.yaw).setPosition(o.x, o.y, o.z).multiply(part.matrix); e.castShadow = e.receiveShadow = true; g.add(e); }
    for (const c of about.cars) if (here(c.x, c.z)) { const o = new T.Mesh(cars[c.model % cars.length]!, coachMaterial()); o.position.set(c.x, c.y, c.z); o.rotation.y = c.yaw; o.castShadow = o.receiveShadow = true; g.add(o); }
    Object.assign(window, { __estate: sum });
    console.log("estate triangles far, middle, near:", sum.join(" "));
  }), []);
  return <><primitive object={g} /><Standing /><People /></>;
}
/** Draws everyone who has been given a place, as the game does. */
function Standing() {
  useFrame(({ clock }) => {
    const t = clock.elapsedTime, e = people.eye;
    for (const list of bystanders().values()) for (const p of list) {
      if (Math.hypot(p.x - e.x, p.z - e.z) > 150) continue;
      const id = p.seed * 977 + Math.round(p.x * 7 + p.z * 13);
      people.put(p.x, p.y, p.z, p.yaw, 0.96 + 0.08 * ((id * 0.37) % 1), outfitFor(id, p.look ?? (id % 5 === 0 && !p.seated ? "sadri" : undefined)), { phase: t * 1.3 + id, stride: 0, pose: p.pose !== undefined ? (p.pose as Pose) : p.seated ? 1 : ([7, 2, 0, 4] as const)[id & 3] });
    }
  });
  return null;
}
/** Every painted wall side by side. */
function Murals() {
  const g = useMemo(() => group((g) => {
    const p = new Press(), out = extras();
    for (let i = 0; i < MURALS; i++) p.at((i % 4) * 14 - 21, i < 4 ? 17 : 1, 0, 0, () => { p.ink(seen("#e4cfa4"), M.plaster).face(-6.6, 6.6, -1, 15, 0); mural(p, 0, 0.6, 10.4, 13.6, i + MURALS * i, out); });
    const t = performance.now(), d = p.done();
    console.log("murals", d.index.length / 3, "triangles", performance.now() - t);
    g.add(solid(d, true, false), signMesh(out.signs));
  }), []);
  return <primitive object={g} />;
}
/** One special place on its own, with its trees, its people and what stands about. ?is=cinema&d=2 */
function One() {
  const q = useMemo(() => new URLSearchParams(location.search), []), is = (q.get("is") ?? "cinema") as keyof typeof DRAW, d = Number(q.get("d") ?? 2) as 0 | 1 | 2;
  const made = useMemo(() => {
    const p = new Press(), high = new Press(), out = extras(), floor = new Press(), home = q.get("scene") === "home", own = home ? RESIDENCES.find((r) => r.key === is) ?? RESIDENCES.at(-1)! : undefined, place = home ? GROUNDS[is] : PLACES[is], garden: Garden = {}, g = new T.Group(), dest = own ? { ...own, sectorId: -1 } : WORLD_DESTINATIONS.find((w) => w.archetype === is)!, wild = dest.sectorId < 0;
    // A home stands on its level pad, with the road along the front and the hill rising on one side and falling on the other.
    const [PW, PD] = PAD[own?.tier ?? "villa"], up = own?.view === "front" ? 1 : -1;
    const slope = (x: number, z: number) => { const out = Math.max(0, Math.abs(x) - PW - 4) * 0.12; return z < -PD - 1 ? up * Math.min(60, (-PD - 1 - z) * 0.62) + out * up : z > PD + 20 ? -up * Math.min(60, (z - PD - 20) * 0.55) : 0; };
    const lift = home && !q.has("land") ? slope : wild && !q.has("flat") ? footing(dest) : () => 0;
    if (home && !q.has("land")) {
      const R = 170, step = 5;
      for (let z = -R; z < R; z += step) for (let x = -R; x < R; x += step) {
        const a = slope(x, z), b = slope(x + step, z), k = slope(x, z + step), l = slope(x + step, z + step), on = z >= PD + 5 && z < PD + 20, steep = Math.max(a, b, k, l) - Math.min(a, b, k, l) > 6;
        floor.ink(on ? seen("#837679") : steep ? seen("#b08a63") : seen("#8b8f42"), on ? M.road : steep ? M.earth : M.lawn, { line: 0 }).quad(x, k - 0.03, z + step, x + step, l - 0.03, z + step, x + step, b - 0.03, z, x, a - 0.03, z);
      }
    } else if (wild && !q.has("flat")) {
      // The ground as it is in the game, with its roads, in the place's own coordinates.
      const c = Math.cos(dest.yaw), s = Math.sin(dest.yaw), R = 150, step = 5, n = (R * 2) / step + 1, h: number[] = [], road: boolean[] = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * step - R, z = j * step - R, X = dest.x + c * x + s * z, Z = dest.z - s * x + c * z; h.push((home ? openLand : landAt)(X, Z) - dest.y - 0.03); const near = nearestNetworkRoad(X, Z); road.push(near.distance < near.width / 2); }
      for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
        const a = j * n + i, b = a + 1, k = a + n, l = k + 1, x = i * step - R, z = j * step - R, on = road[a]! && road[l]!, steep = Math.max(h[a]!, h[b]!, h[k]!, h[l]!) - Math.min(h[a]!, h[b]!, h[k]!, h[l]!) > 6;
        floor.ink(on ? seen("#837679") : steep ? seen("#b08a63") : seen("#8b8f42"), on ? M.road : steep ? M.earth : M.lawn, { line: 0 }).quad(x, h[k]!, z + step, x + step, h[l]!, z + step, x + step, h[b]!, z, x, h[a]!, z);
      }
    } else if (wild) floor.ink(seen("#8b8f42"), M.lawn).slab(-140, 140, -140, 140, -0.03); else {
      floor.ink(seen("#cbb09a"), M.yard).slab(-59, 59, -39, 40, 0).ink(seen("#d9a68c"), M.paving).slab(-68, 68, 40, 45.6, 0.1).ink(seen("#837679"), M.road).slab(-90, 90, 45.6, 60.6, 0.06).ink(seen("#d9a68c"), M.paving).slab(-68, 68, 60.6, 66, 0.1);
    }
    const t = performance.now();
    p.at(0, 0, 0, 0, () => (home ? HOMES[is] : DRAW[is])!(p, high, d, out));
    const body = p.done(), ms = performance.now() - t;
    g.add(solid(floor.done(), false), solid(body, true));
    if (high.n) g.add(solid(high.done(), false));
    // A home you can walk into is furnished here as well. Its doors are left out, so you can look through. ?empty=1 leaves the rooms out.
    const inner = extras(); let within = 0;
    if (home && INSIDES[is] && d === 2 && !q.has("empty")) {
      const r = new Press(), n = INSIDES[is]!.rooms.length, light = lightOf(INSIDES[is]!, { ...own!, x: 0, y: 0, z: 0, yaw: 0 }), data = new Float32Array(32 * ROWS * 4), sheet = new T.DataTexture(data, 32, ROWS, T.RGBAFormat, T.FloatType);
      r.piece = 6; drawInside(r, inner, is, 0); within = r.f;
      for (let i = 0; i < n; i++) for (let k = 0; k < ROWS; k++) data.set(light.subarray((i * ROWS + k) * 4, (i * ROWS + k + 1) * 4), (k * 32 + i) * 4);
      sheet.needsUpdate = true; inkUniforms.inkHomes.value = sheet;
      const made = r.done(), m = new T.Mesh(printed(made), masonry(false, false, true)); m.position.set(...made.centre); m.scale.setScalar(0.01); m.frustumCulled = false; g.add(m);
    }
    const signs = signMesh([...out.signs, ...inner.signs]); if (signs) g.add(signs); out.people.push(...inner.people);
    shine("one", body.lamps);
    for (const [kind, x, z, h, wide] of place?.trees ?? []) sow(garden, kind, x, lift(x, z), z, h, wide);
    const cut = cutShapes(), m = masonry(), cars = parkedModels();
    for (const [kind, x, z, yaw, y = 0] of place?.props ?? []) for (const part of propModel(kind, Math.abs(Math.floor(x * 7 + z * 3))).parts) {
      const o = new T.Mesh(cut[part.shape]!, m); o.matrixAutoUpdate = false; o.matrix.makeRotationY(yaw).setPosition(x, y + 0.05 + lift(x, z), z).multiply(part.matrix); o.castShadow = o.receiveShadow = true; g.add(o);
    }
    for (const [model, x, z, yaw, y = 0] of place?.cars ?? []) { const o = new T.Mesh(cars[model % cars.length]!, coachMaterial()); o.position.set(x, y + 0.05 + lift(x, z), z); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; g.add(o); }
    register("one", out.people);
    Object.assign(window, { __count: { points: p.n, faces: p.f, high: high.f, inside: within, signs: out.signs.length, people: out.people.length, ms: Math.round(ms) }, __ready: true });
    return { g, garden };
  }, []);
  useFrame(({ clock }) => { seconds.value = clock.elapsedTime; });
  return <><primitive object={made.g} /><Grove garden={made.garden} /><Standing /><People />{new URLSearchParams(location.search).get("is") === "railway" && <Train own />}</>;
}
/** One of the eight garages where it stands in the world: its street, the houses round it, the car on show and one at the kerb. ?is=northstar&d=2&near=100, or ?boards=1 for the eight name boards on one wall. */
function Garage() {
  const made = useMemo(() => {
    const q = new URLSearchParams(location.search), g = garageById(q.get("is")), d = Number(q.get("d") ?? 2) as 0 | 1 | 2, reach = Number(q.get("near") ?? 90), y = g.y ?? 0;
    const root = new T.Group(), p = new Press(), high = new Press(), out = extras(), floor = new Press();
    if (q.has("boards")) {
      p.ink(seen("#9a7a62"), M.plaster).box(-9, 9, 0, 14, -0.5, 0, "");
      GARAGES.forEach((b, i) => board(p, out, b.id, i % 2 ? 4.4 : -4.4, 12 - Math.floor(i / 2) * 3, 0.05, 8, seen("#4a3328"), 0.16));
      root.add(solid(p.done(), true), signMesh(out.signs)!); Object.assign(window, { __ready: true });
      return root;
    }
    if (g.y === undefined) {
      const made = drawGround();
      for (const f of [...made.flat, ...made.tall]) root.add(solid(f, false));
      for (const f of made.rails) root.add(solid(f, false, true));
      shine("works", [...made.flat, ...made.tall].flatMap((f) => f.lamps));
    } else {
      // The hill as it is in the game, with its road.
      const R = 120, step = 3, n = (R * 2) / step + 1, h: number[] = [], road: boolean[] = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = g.x + i * step - R, z = g.z + j * step - R, near = nearestNetworkRoad(x, z); h.push(landAt(x, z)); road.push(near.distance < near.width / 2 + 0.6); }
      for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
        const a = j * n + i, b = a + 1, k = a + n, l = k + 1, x = g.x + i * step - R, z = g.z + j * step - R, on = road[a]! && road[l]!, steep = Math.max(h[a]!, h[b]!, h[k]!, h[l]!) - Math.min(h[a]!, h[b]!, h[k]!, h[l]!) > 3.4;
        floor.ink(on ? seen("#837679") : steep ? seen("#b08a63") : seen("#8b8f42"), on ? M.road : steep ? M.earth : M.lawn, { line: 0 }).quad(x, h[k]!, z + step, x + step, h[l]!, z + step, x + step, h[b]!, z, x, h[a]!, z);
      }
      root.add(solid(floor.done(), false));
    }
    const t = performance.now();
    const id = isDrawn(g.id) ? g.id : "northstar";
    p.at(g.x, y, g.z, g.yaw, () => high.at(g.x, y, g.z, g.yaw, () => STREET[id](p, high, d, out)));
    const body = p.done(), ms = performance.now() - t;
    root.add(solid(body, true)); if (high.n) root.add(solid(high.done(), false));
    const signs = signMesh(out.signs); if (signs) root.add(signs);
    shine("one", body.lamps); register("one", out.people);
    // The houses round it.
    if (reach && g.y === undefined) for (const c of squares(parcels().map((l, i) => ({ id: "islamabad-address-" + i, x: l.x, z: l.z, width: l.width, depth: l.depth, floors: l.floors, sectorId: l.id, architecture: l.kind as Lot["architecture"] })))) {
      const far = Math.hypot(Math.max(0, Math.abs(c.x - g.x) - 72), Math.max(0, Math.abs(c.z - g.z) - 72));
      if (far > 700) continue;
      const b = build({ ...c, marks: c.marks.filter((i) => landmarks()[i]!.name !== g.name) }, far < reach ? 1 : 0);
      root.add(solid(b.solid, far < 100)); shine("square " + c.key, b.solid.lamps); if (b.high) root.add(solid(b.high, false));
      const boards = far < reach ? signMesh(b.extras.signs) : null; if (boards) root.add(boards);
    }
    // The car on show, and one waiting at the kerb as at the start of a drive.
    const car = (id: "cm1" | "cm3" | "cm4" | "cm5" | "cm6" | "cm7", x: number, z: number, h: number, yaw: number) => { const o = new T.Mesh(sharedCoach(id, paints[(profiles[id][9] + 2) % paints.length]!), coachMaterial()); o.position.set(x, h, z); o.rotation.y = yaw; o.castShadow = o.receiveShadow = true; root.add(o); };
    const s = garagePoint(g, 6.45, -2.3), e = garageExit(g);
    car(g.cars[1], s.x, s.z, y + 0.1, g.yaw + Math.PI); if (!q.has("empty")) car(g.cars[0], e.x, e.z, (g.y === undefined ? 0 : landAt(e.x, e.z)) + 0.1, e.yaw);
    Object.assign(window, { __count: { points: p.n, faces: p.f, high: high.f, signs: out.signs.length, people: out.people.length, lamps: p.lamps.length, ms: Math.round(ms) }, __ready: true });
    return root;
  }, []);
  useFrame(({ clock }) => { seconds.value = clock.elapsedTime; });
  return <><primitive object={made} /><Standing /><People /></>;
}
export const SCENES: Record<string, Scene> = { place: One, home: One, garage: Garage, murals: Murals, hills: Hills, trees: Trees, cars: Cars, cast: Cast, props: Props, world: World, solids: Solids, front: Front, street: Street, city: City };
