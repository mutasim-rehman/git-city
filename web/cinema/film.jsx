import { Figure } from "@/components/city/PostScene";
import { lens, roll } from "./lens.js";
import { passPoint } from "@/lib/city/passEdges";
import { pass } from "@/lib/city/relief";
import { extend, createRoot, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useMemo } from "react";
import * as T from "three";
import { loadWorld } from "@/lib/district/world";
import { computeCityLayout } from "@/lib/city/layout";
import { airspace } from "@/game/airspace";
import { Air } from "@/components/city/Climate";
import {
  FestivalSky,
  DuskReflections,
  Festival,
} from "@/components/city/Festival";
import { Archipelago } from "@/components/city/Archipelago";
import { Marina } from "@/components/city/Marina";
import { Airframe, Blades } from "@/components/city/Kestrel";
import { FabricCity } from "@/components/city/Fabric";
import { HighStreet, lettering } from "@/components/city/HighStreet";
import { manifest, ShopShells } from "@/components/city/WorldBuildings";
import { prepare } from "@/components/city/blocks";
import { wet } from "@/components/city/Surfaces";
import { Motor } from "@/game/content/Coachwork";
import { Bay } from "@/components/CarShowroom";
import shots from "./shots.js";
extend(T);
let seed = 1589;
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const canvas = document.querySelector("canvas"),
  W = +location.search.slice(1) || 720,
  H = Math.round(W / 2.388 / 2) * 2;
const city = "islamabad",
  layout = computeCityLayout(await loadWorld(city, false)),
  space = airspace(layout.buildings);
const tiles = manifest(layout.buildings),
  root = createRoot(canvas);
await root.configure({
  size: { width: W, height: H, top: 0, left: 0 },
  dpr: 1,
  frameloop: "never",
  shadows: W > 1000,
  gl: {
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  },
  camera: { near: 0.15, far: 10000 },
});
const paint = "#9e261d",
  id = "cm3",
  v = (p) => new T.Vector3(...p);
function path(keys) {
  if (!Array.isArray(keys[0])) return () => v(keys);
  const curve = new T.CatmullRomCurve3(keys.map(v));
  return (u) => curve.getPoint(u);
}
const expose = lens(W, H);
let moment = 0;
function BackgroundAction({ keys, model, index }) {
  const ref = useRef(),
    trajectory = useMemo(() => path(keys), [keys]);
  useFrame(() => {
    const group = ref.current,
      p = trajectory(moment),
      ahead = trajectory(Math.min(1, moment + 0.001)).sub(p);
    group.position.copy(p);
    group.rotation.y = Math.atan2(-ahead.x, -ahead.z);
    if (!model) {
      const swing = 0.48 * Math.sin(moment * 8 + index);
      group.children.forEach((part, j) => {
        if (j) part.rotation.x = (j === 1 || j === 4 ? 1 : -1) * swing;
      });
    }
  });
  return (
    <group ref={ref}>
      {model ? (
        <Motor id={model} />
      ) : (
        <Figure
          profile={{ coat: index % 6, skin: index % 3, hat: index % 2 }}
        />
      )}
    </group>
  );
}
function SetPiece({ s, ready }) {
  const actor = useRef(),
    rotor = useRef(),
    tail = useRef(),
    state = useThree();
  const { hour = 17, rain = 0, cloud = rain, car, heli, bay } = s;
  const sun = Math.cos(((hour - 12) * Math.PI) / 12),
    day = T.MathUtils.smoothstep(sun, -0.18, 0.36),
    high = T.MathUtils.smoothstep(sun, 0.14, 0.85),
    night = sun < -0.045;
  const climate = { hour, rain, cloud, high, day, night, mist: 0, snow: 0 };
  const start = pass.findIndex((p) => p.x < -445 && p.z < -2050);
  const road = new T.CatmullRomCurve3(
    Array.from({ length: 12 }, (_, i) => v(passPoint(start + i, 4, 0.1))),
  );
  const eye = path(s.eye),
    aim = path(s.aim),
    move = path(car || heli || [0, 0, 0]),
    center = s.bridge ? eye(0.5) : move(0.5).add(eye(0.5));
  const atlas = useMemo(
    () => (bay || center.y > 80 || center.z < -1600 ? null : lettering(city)),
    [s],
  );
  const blocks = useMemo(
    () =>
      bay || center.y > 80 || center.z < -1600
        ? []
        : tiles
            .filter((t) => Math.hypot(t.x - center.x, t.z - center.z) < 296)
            .map((t) => prepare(t.lots, t.key, night, city)),
    [s],
  );
  useEffect(() => {
    ready(state);
  }, []);
  useFrame(({ camera, gl }) => {
    const u = moment + 0.18 * (moment * moment * (3 - 2 * moment) - moment),
      pos = move(moment);
    camera.position.copy(eye(u).add(pos));
    camera.lookAt(aim(u).add(pos));
    camera.fov = s.fov + (s.zoom || 0) * u;
    if (s.mm) camera.setFocalLength(s.mm);
    camera.updateProjectionMatrix();
    gl.toneMappingExposure = s.exposure || 1;
    const blend = T.MathUtils.smoothstep(moment, 0, 1);
    climate.rain = T.MathUtils.lerp(rain, s.endRain ?? rain, blend);
    climate.cloud = T.MathUtils.lerp(cloud, s.endCloud ?? cloud, blend);
    wet.value = climate.rain;
    if (actor.current) {
      actor.current.position.copy(pos);
      actor.current.rotation.y = s.yaw || 0;
      if (s.bridge) {
        const t = 0.08 + moment * 0.78,
          dir = road.getTangentAt(t);
        actor.current.position.copy(road.getPointAt(t));
        actor.current.rotation.set(
          Math.asin(dir.y),
          Math.atan2(-dir.x, -dir.z),
          0,
          "YXZ",
        );
      } else if (car && actor.current.children.length)
        roll(actor.current, move(0).distanceTo(pos));
    }
    if (rotor.current) {
      rotor.current.rotation.y = moment * s.n * 0.85;
      tail.current.rotation.x = moment * s.n * 1.4;
    }
  }, -10);
  useFrame(({ gl, scene, camera }) => {
    if (s.focus)
      expose(
        gl,
        scene,
        camera,
        T.MathUtils.lerp(
          ...s.focus,
          T.MathUtils.smoothstep(moment, 0.14, 0.83),
        ),
        s.iris || 40,
      );
    else gl.render(scene, camera);
  }, 1);
  if (bay)
    return (
      <Bay
        cinematic
        id={id}
        paint={paint}
        lights={bay === 2}
        angle={{ current: 0 }}
        view={0}
      />
    );
  const d = s.range || 110,
    focus = center.clone();
  focus.y = Math.max(0, focus.y - 12);
  const light = new T.DirectionalLight(
    night ? "#7c98cc" : high > 0.5 ? "#fff3e0" : "#ffd8aa",
    night ? 0.65 : 1.9 + day * 1.65,
  );
  light.position
    .copy(focus)
    .add(
      new T.Vector3(
        570 * Math.sin(((hour - 12) * Math.PI) / 12),
        245 + 445 * high,
        -280,
      ),
    );
  light.target.position.copy(focus);
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -d,
    right: d,
    top: d,
    bottom: -d,
    near: 5,
    far: 2000,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(W < 1000 ? 1024 : 3072, W < 1000 ? 1024 : 3072);
  light.shadow.normalBias = 0.08;
  light.shadow.bias = -0.000045;
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
      <hemisphereLight
        args={[night ? "#5a78ad" : "#9bc0e0", night ? "#282233" : "#6e5d4e", night ? 0.34 : 0.72]}
      />
      <fog
        attach="fog"
        args={[
          night ? "#151f33" : high > 0.5 ? "#a8bfd1" : "#c8b2a0",
          160,
          s.far || 3200,
        ]}
      />
      <Air a={climate} street={false} />
      <FestivalSky
        climate={climate}
        radius={6500}
        weather={high > 0.55 ? 3 : hour < 12 ? 1 : 0}
      />
      <DuskReflections night={night} storm={cloud > 0.54} />
      <Festival park={layout.park} />
      <Archipelago
        cinematic
        space={space}
        layout={layout}
        stages={[3, 3, 3, 3, 3, 3, 3]}
        mask={127}
        night={night}
        target={-1}
      />
      <Marina space={space} restored />
      <FabricCity buildings={layout.buildings} powered={127} />
      <ShopShells />
      {blocks.map((b) => (
        <HighStreet key={b.key} block={b} atlas={atlas} />
      ))}
      {s.extras?.map(([model, ...keys], index) => (
        <BackgroundAction key={index} keys={keys} model={model} index={index} />
      ))}
      <group ref={actor}>
        {car && <Motor id={id} color={paint} />}
        {heli && (
          <>
            <Airframe cockpit={false} />
            <group ref={rotor} position={[0, 4.15, 0]}>
              <Blades />
            </group>
            <group
              ref={tail}
              position={[-0.48, 3.36, 8.1]}
              scale={0.16}
              rotation-z={Math.PI / 2}
            >
              <Blades />
            </group>
          </>
        )}
      </group>
    </>
  );
}
let state, s;
window.setup = async (i) => {
  s = shots[i];
  seed = 1589 + i;
  state = await new Promise((ready) =>
    root.render(<SetPiece key={i} s={s} ready={ready} />),
  );
  moment = 0;
  state.clock.elapsedTime = 0;
  window.gc?.();
  state.advance(0);

  window.gc?.();
  state.advance(0);
  console.log(i, state.gl.info.render.triangles, state.gl.info.render.calls);
  return s.n;
};
const negative = document.createElement("canvas");
negative.width = W;
negative.height = H;
const ctx = negative.getContext("2d", { alpha: false });
window.frame = (f) => {
  const count = W < 1000 ? 1 : (s.samples ?? (s.heli ? 5 : s.car ? 3 : 2));
  for (let k = 0; k < count; k++) {
    const t = f + ((k + 0.5) / count) * (s.shutter ?? 0.38);
    moment = t / s.n;
    state.advance((t / 30) * (s.speed ?? 1));
    if (state.gl.getContext().isContextLost())
      throw Error("WebGL context lost");
    ctx.globalAlpha = 1 / (k + 1);
    ctx.drawImage(canvas, 0, 0);
  }
  return negative.toDataURL("image/jpeg", 0.982).split(",")[1];
};
