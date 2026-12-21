"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Point, Space } from "@/game/airspace";
import { FootTraffic, type Pedestrian } from "@/game/ai/FootTraffic";
import type { RoadSegment } from "@/lib/city/layout";
import { citySchedule } from "@/lib/city/schedule";
import { rainfall } from "./Surfaces";
import { applyStylizedShader } from "@/lib/city/stylizedShader";

const skins = ["#d49870", "#c98b64", "#e6b08c", "#a36846", "#eab991"];
const hair = ["#26242a", "#45332a", "#2b3040", "#3b2c27", "#3d3330", "#736c66"];
// Vibrant harmonious animated-film clothing palette (Pakistani kurta/dupatta + contemporary coats)
const tops = ["#347d65", "#d45d4a", "#3d6994", "#e5a63e", "#8f4e6d", "#648f5a",
  "#e8dec8", "#46586e", "#7bb4c4", "#f5ebd4", "#bf7051", "#89658f"];
const bottoms = ["#243342", "#3e536e", "#786254", "#455763", "#efe4ce"];
const accents = ["#d76a5e", "#2d8f85", "#f0b44c", "#426a9c", "#9c4d7a", "#364c5c"];
const sides = [-1, 1];

// A shared bevelled octagonal section for clothing, heads and articulated
// limbs. A darker lower ring suggests occlusion beneath sleeves and collars.
function figureGeometry() {
  const g = new T.CylinderGeometry(.5, .5, 1, 8, 3, true);
  const pos = g.getAttribute("position");
  const rgb = new Float32Array(3 * pos.count);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const end = Math.abs(y) > .4;
    const width = end ? .53 : 1;
    pos.setXYZ(i, pos.getX(i) * width, end ? y : y * 2.07, pos.getZ(i) * width);
    rgb.fill(.88 + .24 * y, 3 * i, 3 * i + 3);
  }
  // Close the cut ends with fans using the existing perimeter vertices.
  const indices = Array.from(g.index!.array);
  for (let i = 1; i < 7; i++) indices.push(0, i, i + 1, 27, 28 + i, 27 + i);
  g.setIndex(indices);
  g.setAttribute("color", new T.BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  return g;
}

function shadowGeometry() {
  const g = new T.CircleGeometry(.5, 12).rotateX(-Math.PI / 2);
  const color = new Float32Array(g.attributes.position.count * 4);
  color[3] = .54;
  g.setAttribute("color", new T.BufferAttribute(color, 4));
  return g;
}

const capacity = 4096;

function renderKit() {
  const obj = new T.Object3D();
  const color = new T.Color();
  const colors = new Map<string, T.Color>();
  let mesh: T.InstancedMesh, shadows: T.InstancedMesh;
  let x = 0, y = 0, z = 0, yaw = 0, cos = 0, sin = 0, scale = 1;
  let count = 0, shadowCount = 0;

  function put(u: number, v: number, w: number, width: number, height: number,
    depth: number, tint: string, pitch = 0, twist = 0) {
    if (count >= capacity) return;
    obj.position.set(x + scale * (cos * u + sin * w), y + scale * v, z + scale * (-sin * u + cos * w));
    obj.rotation.set(pitch, yaw + twist, 0, "YXZ");
    obj.scale.set(width * scale, height * scale, depth * scale);
    obj.updateMatrix();
    mesh.setMatrixAt(count, obj.matrix);
    if (!colors.has(tint)) colors.set(tint, color.set(tint).clone());
    mesh.setColorAt(count++, colors.get(tint)!);
  }

  function limb(x: number, y: number, z: number, Y: number, Z: number, size: number, tint: string) {
    put(x, (y + Y) / 2, (z + Z) / 2, size, Math.hypot(Y - y, Z - z) + .055,
      size * 1.06, tint, Math.atan2(z - Z, y - Y));
  }

  function draw(p: Pedestrian, t: number, umbrellaChance: number) {
    const { id, area, activity, width, moving, gait } = p;
    x = p.x;
    y = p.base;
    z = p.z;
    yaw = p.yaw;
    cos = Math.cos(yaw);
    sin = Math.sin(yaw);
    scale = p.scale;
    const near = p.distance < 70, close = p.distance < 35;
    const seated = activity === "sit";
    const work = activity === "work";
    const staff = area === "hospital" && !seated && id % 3 !== 2;
    const vest = area === "construction" || area === "factory";
    const uniform = area === "school" && scale < .9;
    const coat = staff || area === "village" || id % 4 === 1;
    const scarf = !vest && !staff && !uniform && id % 4 === 1;
    const bag = !seated && !vest && (uniform || area === "stop" || id % 7 === 2);
    const umbrella = !seated && !work && p.umbrella < umbrellaChance;
    const skin = skins[id % skins.length];
    const shirt = staff ? (id % 2 ? "#f3f7f7" : "#30998f") : vest ? "#ea961d" :
      uniform ? "#f7f2e0" : area === "workshop" ? "#2c5373" : tops[id * 7 % tops.length];
    const trouser = coat && !staff ? "#e7dbc3" : staff || uniform || vest ? "#293b53" : bottoms[id % 5];
    const trim = accents[id % accents.length];
    const jogging = p.crossing?.started !== undefined;
    const step = Math.sin(gait) * moving * (jogging ? 1.37 : 1);
    // Chair top is .69 m above the site datum. Keep the thigh on that
    // plane across different apron elevations and body scales.
    const hip = seated ? (.69 + (p.site?.y ?? 0) - y) / scale + .08 : .885 + .022 * Math.cos(2 * gait) * moving;
    const sway = Math.sin(t * 1.68 + id);
    const shoulder = hip + .49 + sway * .007;
    const lean = (work ? .08 - .046 * sway : (jogging ? .095 : .025) * moving)+p.stumble*.28;
    const turn = (activity === "chat" || activity === "wait" ? .29 : .12) * sway + p.alert*(id%2 ? .56 : -.56);
    const garment = seated ? 0 : coat ? .22 : .04;

    put(0, hip + .246 - garment / 2, lean / 2, .428 * width, .63 + garment, .295, shirt, lean);
    put(0, shoulder + .245, lean + .02, .247, .313, .268, skin, 0, turn);
    put(0, shoulder + .345, lean, vest ? .332 : .27, vest ? .2 : .165, .307,
      vest ? "#ffcc32" : scarf ? trim : hair[id % hair.length], 0, turn);

    if (p.distance < 118) {
      obj.position.set(x, y + .021, z);
      obj.rotation.set(0, yaw, 0);
      obj.scale.set(1.2 * scale, 1, .89 * scale);
      obj.updateMatrix();
      shadows.setMatrixAt(shadowCount++, obj.matrix);
    }
    if (near) {
      put(0, shoulder + .09, lean, .158, .165, .165, skin);
      put(0, shoulder - .036, lean, .515 * width, .185, .263, shirt, 0, step * .1);
      if (vest) {
        put(0, shoulder + .291, lean + .045, .36, .042, .4, "#f8c230");
        for (const y of [.04, .16]) put(0, hip + y, lean / 2, .455 * width, .056, .307, "#eff0ac");
      } else if (scarf) {
        put(0, shoulder + .18, lean - .076, .318, .44, .23, trim);
        put(0, shoulder + .022, lean, .474, .137, .365, trim);
        put(-.135, shoulder - .24, lean + .132, .144, .515, .05, trim, -.08);
      } else if (id % 3 === 1 || uniform) {
        put(0, shoulder + .355, lean + .103, .295, .056, .26, uniform ? "#283b55" : trim);
      }
      if (bag) {
        put(0, hip + .28, -.173, .318, .426, .21, "#624637");
        put(0, hip + .24, -.252, .252, .23, .082, "#ab7244");
      }
      if (close) {
        for (const side of sides) {
          put(.052 * side + .13 * Math.sin(turn), shoulder + .256, lean + .14 - .05 * side * Math.sin(turn),
            .024, .029, .022, "#30242a", 0, turn);
          if (bag) put(.15 * side, shoulder - .101, lean + .083, .039, .366, .047, "#493831");
        }
        if (staff) put(.102, shoulder - .12, lean + .13, .088, .065, .029, "#134871");
        if (id % 5 === 0) put(0, shoulder + .146, lean + .071, .211, .124, .188, hair[id % hair.length]);
      }
    }

    for (const side of sides) {
      const lx = side * width * .112;
      const az = (seated ? .33 : side * step * .266);
      if (near) {
        // Pin the support foot, lift only the returning foot, solve equal
        // thigh and shin lengths for a forward-bending knee.
        const ay = .095 + (seated ? 0 : Math.max(0, Math.cos(gait) * side) * moving * (jogging ? .235 : .133));
        const reach = Math.hypot(hip - ay, az);
        const bend = Math.sqrt(Math.max(0, .424 ** 2 - .25 * reach ** 2));
        const ky = seated ? hip : (hip + ay) / 2 + bend * az / reach;
        const kz = seated ? .387 : az / 2 + bend * (hip - ay) / reach;
        limb(lx, hip, 0, ky, kz, .198, trouser);
        limb(lx, ky, kz, ay, az, .155, trouser);
        put(lx, ay - .034, az + .066, .166, .125, .292, "#2b2931", -.15 * step * side);
      } else {
        put(lx, hip / 2, az * .5, .19, hip, .214, trouser, -.28 * step * side);
      }
      const ax = side * .258 * width;
      const carrying = umbrella && side === 1;
      const gesture = (activity === "chat" && side === 1) || work;
      const elbowZ = lean - .12 * step * side + (carrying || seated ? .14 : gesture ? .09 : -.02);
      const handZ = carrying ? .274 : gesture || seated || p.stumble>.2 ? .323 : elbowZ - .094 * step * side + (jogging ? .21 : .089);
      const handY = shoulder + p.stumble*.42 - (carrying ? .064 : gesture ? .225 - .098 * Math.sin(3.2 * t + id) : seated ? .395 : jogging ? .27 : .542);
      if (near) {
        limb(ax, shoulder, lean, shoulder - .28, elbowZ, .149, shirt);
        limb(ax, shoulder - .28, elbowZ, handY, handZ, .113, vest || work ? skin : shirt);
        put(ax, handY - .037, handZ + .01, .102, .149, .119, skin);
      } else put(ax, shoulder - .25, elbowZ, .144, .58, .15, shirt, side * step * .32);
    }
    if (umbrella) {
      put(.258 * width, 1.68, .274, .024, .966, .024, "#272e37");
      put(.19, 1.985, .176, 1.269, .161, 1.269, trim);
      put(.19, 2.084, .176, .892, .152, .892, trim);
    }
  }

  function begin(batch: T.InstancedMesh, contacts: T.InstancedMesh) {
    mesh = batch;
    shadows = contacts;
    count = shadowCount = 0;
  }

  function flush(batch: T.InstancedMesh, n: number) {
    batch.count = n;
    if (!n) return;
    for (const attr of [batch.instanceMatrix, batch.instanceColor]) {
      if (!attr) continue;
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * attr.itemSize);
      attr.needsUpdate = true;
    }
  }

  return { draw, begin, finish() { flush(mesh, count); flush(shadows, shadowCount); } };
}

export function LivingCrowds({
  space, roads, pose, time, hour, rain, snow, paused = false,
}: {
  space: Space;
  time: { current: number };
  roads: RoadSegment[];
  pose: Point | null;
  hour: number;
  rain: number;
  snow: number;
  paused?: boolean;
}) {
  const crowd = useMemo(() => new FootTraffic(roads), [roads]);
  const kit = useMemo(() => renderKit(), []);
  const figure = useMemo(() => figureGeometry(), []);
  const shadow = useMemo(() => shadowGeometry(), []);
  const elapsed = useRef(0);
  const initialized = useRef(false);
  useEffect(() => () => { figure.dispose(); shadow.dispose(); }, [figure, shadow]);
  const people = useRef<T.InstancedMesh>(null);
  const contacts = useRef<T.InstancedMesh>(null);
  useFrame((_, rawDt) => {
    if (!people.current || !contacts.current) return;
    // Keep the last two instance buffers on the GPU between animation ticks.
    // At high refresh rates the crowd needn't rebuild every limb every frame.
    elapsed.current += rawDt;
    if (initialized.current && elapsed.current < (paused ? .2 : 1 / 60)) return;
    initialized.current = true;
    const dt = paused ? 0 : Math.min(elapsed.current, .08);
    elapsed.current = 0;
    const s = citySchedule(hour, Math.max(rain, rainfall.value), snow);
    crowd.step(space, pose ?? { x: 0, z: 0 }, s, dt, time.current);
    kit.begin(people.current, contacts.current);
    for (const p of crowd.visible) kit.draw(p, crowd.time, s.umbrellaChance);
    kit.finish();
  });
  return (
    <>
      <instancedMesh ref={people} args={[figure, undefined, capacity]} frustumCulled={false} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={.92}
          metalness={0}
          customProgramCacheKey={() => "canvas-crowd"}
          onBeforeCompile={(shader) =>
            applyStylizedShader(shader, {
              rampStrength: 0.94,
              shadowTintStrength: 0.76,
              rimStrength: 0.4,
              brushStrength: 0.12,
              brushScale: 0.9,
              specStyle: 0.92,
            })
          }
        />
      </instancedMesh>
      <instancedMesh ref={contacts} args={[shadow, undefined, 96]} frustumCulled={false}>
        <meshBasicMaterial vertexColors transparent depthWrite={false} />
      </instancedMesh>
    </>
  );
}
