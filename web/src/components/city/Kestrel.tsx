import * as T from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { openLand, ridgeSites, type Ship, type Space } from "@/game/airspace";
import { bodyShadow, kestrelSkin, rotorSkin, type KestrelSkin, type RotorSkin } from "@/game/content/kestrelInk";
import { planKestrel, planRotor, TURN, type KestrelPlan } from "@/game/content/kestrelShapes";
import { solid } from "@/ink/build/masonry";
import { drawPad } from "@/ink/build/pads";
import { M, Press, type Lamp } from "@/ink/build/press";
import { shine } from "@/ink/lamplight";

/** Built once each and shared by everybody who flies. */
const plans: (KestrelPlan | undefined)[] = [], blades: (T.BufferGeometry | undefined)[] = [];
const plan = (near: boolean) => (plans[near ? 1 : 0] ??= planKestrel(near));
const rotor = (near: boolean) => (blades[near ? 1 : 0] ??= planRotor(near));
/** Beyond this the simple drawing is enough. */
const FAR = 75;
const eye = new T.Vector3();
const apart = (o: T.Object3D, camera: T.Camera) => eye.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.position);

type Sway = { spin: number; x: number; vx: number; z: number; vz: number; t: number };
function fly(skin: KestrelSkin, v: Sway, s: Ship | undefined, light: boolean, delta: number) {
  const dt = Math.min(delta, 0.05), rpm = s ? s.rpm : 1, { kesMove, kesFlight } = skin.motion, move = kesMove.value;
  v.t += dt;
  v.spin = (v.spin + dt * rpm * 34) % (Math.PI * 2);
  move[TURN.TAIL]!.set(v.spin, 0, 0);
  for (let i = 0; i < 2; i++) {
    const h = dt / 2, breath = Math.sin(v.t * 2.1) * 0.03 * rpm;
    v.vz += ((-(s?.roll ?? 0) + breath - v.z) * 30 - v.vz * 2.2) * h;
    v.z += v.vz * h;
    v.vx += ((-(s?.pitch ?? 0) - Math.min(0.5, (s?.speed ?? 0) * 0.008) + breath - v.x) * 30 - v.vx * 2.2) * h;
    v.x += v.vx * h;
  }
  move[TURN.CHAIN]!.set(v.x, 0, v.z);
  const blur = T.MathUtils.smoothstep(rpm, 0.55, 0.95);
  kesFlight.value.set(blur, v.t % 1.36 < 0.085 ? 1 : 0, light ? 1 : 0, kesFlight.value.w);
  skin.tail.uniforms.spin!.value = blur;
}

/** The machine without its main rotor. Give it a `ship` to make it answer to the controls. */
export function Airframe({ cockpit, ship, light = false }: { cockpit: boolean; ship?: Ship; light?: boolean }) {
  const skin = useMemo(() => kestrelSkin(), []), sway = useRef<Sway>({ spin: 0, x: 0, vx: 0, z: 0, vz: 0, t: 0 });
  const root = useRef<T.Group>(null), near = useRef<T.Group>(null), far = useRef<T.Mesh>(null), tail = useRef<T.Mesh>(null);
  useEffect(() => () => skin.dispose(), [skin]);
  useEffect(() => { skin.hide(cockpit); }, [skin, cockpit]);
  useFrame(({ camera }, delta) => {
    if (!root.current || !near.current || !far.current) return;
    fly(skin, sway.current, ship, light, delta);
    const close = cockpit || apart(root.current, camera) < FAR;
    near.current.visible = close;
    far.current.visible = !close;
    if (tail.current) tail.current.rotation.z = -sway.current.t * 5;
  });
  return (
    <group ref={root}>
      <group ref={near}>
        <mesh geometry={plan(true).body} material={skin.body} customDepthMaterial={bodyShadow} castShadow receiveShadow />
        {!cockpit && <mesh geometry={plan(true).glass!} material={skin.glass} renderOrder={2} />}
      </group>
      <mesh ref={far} geometry={plan(false).body} material={skin.body} customDepthMaterial={bodyShadow} castShadow receiveShadow visible={false} />
      {!cockpit && (
        <group position={[-0.5, 3.36, 8.1]} rotation-y={Math.PI / 2}>
          <mesh ref={tail} material={skin.tail} renderOrder={3}><ringGeometry args={[0.1, 1.2, 32, 1]} /></mesh>
        </group>
      )}
    </group>
  );
}

type Turn = { was: number; pace: number; own: number };
/** Reads how fast the group it hangs in turns, so whoever uses it only has to turn that group. */
function sweep(skin: RotorSkin, v: Turn, hub: T.Object3D, solidOnes: T.Mesh, arcs: T.Mesh, delta: number) {
  const dt = Math.min(Math.max(delta, 1e-3), 0.1), turn = hub.rotation.y - v.was;
  v.was = hub.rotation.y;
  v.pace += (Math.min(1, Math.abs(turn) / dt / 24) - v.pace) * (1 - Math.exp(-dt * 5));
  const blur = T.MathUtils.smoothstep(v.pace, 0.52, 0.92);
  v.own += dt * 4.6 * v.pace;
  // The arcs go round at a speed the eye can follow, whatever the blades do.
  arcs.rotation.z = v.own - hub.rotation.y;
  arcs.visible = arcs.castShadow = blur > 0.05;
  solidOnes.castShadow = blur < 0.7;
  skin.motion.kesFlight.value.x = blur;
  skin.sweep.uniforms.spin!.value = blur;
}
/** The main rotor. `inside` is for the pilot, who sees it from below through the roof. */
export function Blades({ inside = false }: { inside?: boolean }) {
  const skin = useMemo(() => rotorSkin(), []), turn = useRef<Turn>({ was: 0, pace: 0, own: 0 });
  const root = useRef<T.Group>(null), solidOnes = useRef<T.Mesh>(null), arcs = useRef<T.Mesh>(null);
  useEffect(() => () => skin.dispose(), [skin]);
  useEffect(() => { skin.sit(inside); }, [skin, inside]);
  useFrame((_, delta) => {
    const hub = root.current?.parent;
    if (hub && solidOnes.current && arcs.current) sweep(skin, turn.current, hub, solidOnes.current, arcs.current, delta);
  });
  return (
    <group ref={root}>
      <mesh ref={solidOnes} geometry={rotor(true)} material={skin.blades} customDepthMaterial={bodyShadow} castShadow receiveShadow={false} frustumCulled={!inside} />
      <group rotation-x={-Math.PI / 2} position-y={0.1}>
        <mesh ref={arcs} material={skin.sweep} customDepthMaterial={skin.cast} renderOrder={3} frustumCulled={!inside} visible={false}><ringGeometry args={[0.7, 7.3, 72, 1]} /></mesh>
      </group>
    </group>
  );
}
/** Every place to land, with lanterns that light the deck after dark. */
export function Ports({ space }: { space: Space }) {
  const root = useMemo(() => {
    const root = new T.Group(), lamps: Lamp[] = [];
    for (const { x, y, z, base, name, garden } of space.pads) {
      // The palace draws its own.
      if (garden) continue;
      const water = name === "South Quay" || name === "Azure Float", roof = base === y - 17 || (!water && !ridgeSites.some(([a, b]) => a === x && b === z));
      let low = base;
      if (!water && !roof) for (let i = 0; i < 16; i++) low = Math.min(low === base ? Infinity : low, openLand(x + 12 * Math.sin((i * Math.PI) / 8), z + 12 * Math.cos((i * Math.PI) / 8)) - 1);
      const p = new Press();
      p.at(x, y, z, 0.35, () => drawPad(p, water ? "water" : roof ? "roof" : "hill", y - low));
      // A gangway joins the float to the city quay.
      if (name === "South Quay") p.ink("#8d6242", M.plank).box(x - 46, x - 10, y - 0.35, y - 0.02, z - 2.6, z + 2.6, "").ink("#5b4034", M.plank).box(x - 46, x - 10, y - 1.5, y - 0.4, z - 2.2, z - 1.7, "").box(x - 46, x - 10, y - 1.5, y - 0.4, z + 1.7, z + 2.2, "");
      const made = p.done();
      root.add(solid(made));
      lamps.push(...made.lamps);
    }
    return { root, lamps };
  }, [space]);
  useEffect(() => {
    const dark = shine("landing", root.lamps);
    return () => { dark(); root.root.children.forEach((m) => (m as T.Mesh).geometry.dispose()); };
  }, [root]);
  return <primitive object={root.root} />;
}
