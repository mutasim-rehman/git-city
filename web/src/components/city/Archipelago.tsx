"use client";
import {scenery} from "@/lib/city/scenery";
import type {InkStreetManifest} from "./ink/Sites";
import {
  INK_GATE_C_STREET_CUTOUT,
  INK_GATE_D_STREET_CUTOUT,
  isTrunkBlockedByInkSite,
} from "./ink/Sites";
import {groundFinish} from "./Surfaces"
import {Planting,type Plant} from "./Planting";
import { Calder } from "./Calder";
import { pavement, sea } from "@/lib/city/relief";
import { HarborVessel, type VesselKind } from "./Boats";
import { Boulevard } from "./Boulevard";
import { jobs } from "./Relay";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { shores } from "@/lib/city/sound";
import type { RoadGraph } from "@/game/world/RoadGraph";
import type { CityLayoutResult } from "@/lib/city/layout";

type Part = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
  number?,
];
function Batch({
  items,
  shape = "box",
  light = false,
}: {
  items: Part[];
  shape?: "box" | "roof";
  light?: boolean;
}) {
  const ref = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!,
      o = new T.Object3D(),
      c = new T.Color();
    items.forEach(([x, y, z, w, h, d, col, rx = 0, rz = 0, ry = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz,"YXZ");
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(col));
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, Math.max(1, items.length)]}
      castShadow={shape === "roof"}
      receiveShadow
    >
      {shape === "box" ? (
        <boxGeometry />
      ) : (
        <cylinderGeometry args={[0.15, 0.5, 1, 8]} />
      )}
      {light ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial flatShading roughness={0.86} onBeforeCompile={shape==="box"?groundFinish:undefined} />
      )}
    </instancedMesh>
  );
}

export function Archipelago({
  cinematic = false,
  space,
  stages,
  layout,
  mask,
  night,
  target,
  inkManifest = null,
}: {
  space: import("@/game/airspace").Space;
  cinematic?: boolean;
  stages: number[];
  layout: CityLayoutResult;
  mask: number;
  night: boolean;
  target: number;
  inkManifest?: InkStreetManifest | null;
}) {
  const g = useMemo(
    () => {
      const cutout =
        inkManifest?.scope === "gate-d"
          ? INK_GATE_D_STREET_CUTOUT
          : INK_GATE_C_STREET_CUTOUT;
      return scenery(
        layout,
        mask,
        inkManifest
          ? {
              excludeBuildingIds: inkManifest.ownedIds,
              excludeTrunk: (x, z) => isTrunkBlockedByInkSite(x, z, inkManifest),
              splitStreetInterval: {
                axisZ: cutout.axisZ,
                halfZ: cutout.halfZ,
                minX: cutout.minX,
                maxX: cutout.maxX,
                junctionXs: cutout.junctions.map((j) => j.x),
              },
              excludeMeridianNorthWharf: inkManifest.scope === "gate-d",
              clipMeridianWestGardenX: inkManifest.scope === "gate-d" ? 321.5 : undefined,
            }
          : undefined,
      );
    },
    [layout, mask, inkManifest],
  );
  useLayoutEffect(()=>{
    const clean=g.trunks.map(([x,z,h])=>space.add(x,z,.5,.5,h*.7,"trunk"));
    for(const [x,z,w,d,h] of g.rails)clean.push(space.add(x,z,w,d,h,"rail"));
    return ()=>clean.forEach(dispose=>dispose());
  },[space,g]);
  const trees=useMemo(()=>{
    const crowns:Plant[]=g.leaf.map(([x,y,z,w,h,d,col])=>[x,y,z,w,h,d,col]);
    const stems:Plant[]=g.trunks.map(([x,z,h])=>[x,h*.35,z,1,h*.7,1,"#714536"]);
    const grass:Plant[]=[];
    g.trunks.forEach(([x,z],i)=>{
      if(Math.abs(x)>130||Math.abs(z)>302||Math.abs(x)<25)return;
      for(let j=0;j<6;j++){
        const a=i*2.7+j*2.4,r=1+j*.55;
        grass.push([x+r*Math.cos(a),.052,z+r*Math.sin(a),1.8,.54+.27*Math.sin(a),1.7,j%2?"#89a64b":"#688646"]);
      }
    });
    return {crowns,stems,grass};
  },[g]);
  const rings = useRef<T.Group>(null);
  useFrame(({ clock }) => {
    rings.current?.children.forEach((m, i) => {
      m.rotation.y = clock.elapsedTime * 0.48;
      m.position.y = 30 + 4 * Math.sin(clock.elapsedTime + i);
    });
  });
  return (
    <>
      <Calder space={space} night={night} plots={layout.buildings} inkManifest={inkManifest} />
      <PortLife mask={mask} />
      <Boulevard space={space}/>
      <Stations stages={stages} mask={mask} />
      <Batch items={g.stone} />
      <Planting rows={trees.crowns} kind="crown"/>
      <Planting rows={trees.stems} kind="trunk"/>
      <Planting rows={trees.grass} kind="grass"/>
      <Batch items={g.roofs} shape="roof" />
      <Batch items={g.lamps} light />
      {!cinematic && <>
      <group ref={rings}>
        {shores.map(({ x, z, color }, i) => (
          <group key={i} position={[x, 30, z]}>
            <mesh rotation-z={Math.PI / 4}>
              <torusGeometry args={[12, 1.2, 6, 4]} />
              <meshBasicMaterial
                color={mask & (1 << i) ? "#73ffdd" : color}
                toneMapped={false}
              />
            </mesh>
            <mesh>
              <octahedronGeometry args={[5]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      {shores.map(({ x, z, color }, i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 115, 0]}>
            <cylinderGeometry args={[2, 6, 230, 12, 1, true]} />
            <meshBasicMaterial
              color={mask & (1 << i) ? "#65ffdb" : color}
              transparent
              opacity={target === i ? 0.62 : 0.15}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      </>}
    </>
  );
}

function PortLife({ mask }: { mask: number }) {
  const minute = useRef<T.Group>(null),
    boats = useRef<T.Group>(null);
  const time = useRef(0);
  useFrame((_, dt) => {
    time.current += Math.min(dt, 0.1);
    if (mask & 2) minute.current!.rotation.z -= dt * 0.65;
    boats.current!.children.forEach((boat, i) => {
      const t = time.current * (0.068 + 0.008 * i) + i * 1.93;
      const u = Math.cos(t),
        v = Math.sin(t);
      boat.position.set(
        (i % 2 === 0 ? 1 : -1) * (518 + 12 * i),
        sea + 0.08 + Math.sin(t * 15) * 0.18,
        v * 1240,
      );
      boat.rotation.y = u > 0 ? 0 : Math.PI;
      boat.rotation.z = Math.cos(t * 14) * 0.032;
    });
  });
  return (
    <>
      <group position={[0, 40, -687]}>
        <mesh>
          <circleGeometry args={[9, 32]} />
          <meshBasicMaterial color={mask & 2 ? "#ffe4a0" : "#f3d6ad"} />
        </mesh>
        <mesh>
          <torusGeometry args={[9, 1.1, 6, 32]} />
          <meshStandardMaterial color="#30485b" />
        </mesh>
        <group ref={minute}>
          <mesh position={[0, 3, 0.3]}>
            <boxGeometry args={[0.8, 7, 0.4]} />
            <meshBasicMaterial color="#1a2a34" />
          </mesh>
        </group>
        <mesh position={[2, 1, 0.5]} rotation-z={-1.1}>
          <boxGeometry args={[1, 5, 0.4]} />
          <meshBasicMaterial color="#1a2a34" />
        </mesh>
      </group>
      <group ref={boats}>
        {shores.map((_, i) => {
          const kinds: VesselKind[] = [
            "ferry",
            "yacht",
            "sailboat",
            "ferry",
            "trawler",
            "sailboat",
            "yacht",
          ];
          const hulls = [
            "#1f3347",
            "#273a4c",
            "#23494a",
            "#243547",
            "#783228",
            "#d9d2c4",
            "#2b3d4f",
          ];
          const trims = [
            "#b85e38",
            "#c5b396",
            "#1b3838",
            "#3c6a7d",
            "#b46b36",
            "#213649",
            "#8d3e2f",
          ];
          return (
            <group key={i} visible={!!(mask & (1 << i))}>
              <HarborVessel
                kind={kinds[i % kinds.length]}
                hullColor={hulls[i % hulls.length]}
                trimColor={trims[i % trims.length]}
                scale={0.95}
              />
            </group>
          );
        })}
      </group>
    </>
  );
}

export function SignalPath({
  route,
  graph,
  x,
  z,
  stop,
  compact = false,
}: {
  route: string[];
  graph: RoadGraph;
  x: number;
  z: number;
  stop: boolean;
  compact?: boolean;
}) {
  const marks = useMemo(() => {
    const items: Part[] = [];
    let ahead=0
    for (let i = 1; i < route.length && ahead<185; i++) {
      const a = graph.nodes.get(route[i - 1])!,
        b = graph.nodes.get(route[i])!;

      const dx = b.x - a.x,
        dz = b.z - a.z,
        n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 10));
      ahead+=Math.hypot(dx,dz)
      const angle=Math.atan2(dx,dz)
      for(let j=0;j<n;j++){
        const x=a.x+dx*(j+.5)/n,z=a.z+dz*(j+.5)/n
        for(const side of [-1,1]){
          const u=x+side*.68*Math.cos(angle),v=z-side*.68*Math.sin(angle)
          const yaw=angle-side*.8
          const slope=Math.atan2(pavement(u+Math.sin(yaw),v+Math.cos(yaw))-pavement(u-Math.sin(yaw),v-Math.cos(yaw)),2)
          items.push([u,pavement(u,v)+.32,v,.49,.085,2.34,"#ffcb65",-slope,0,yaw])
        }
      }
    }
    return items;
  }, [route, graph]);
  return (
    <>
      <Batch items={marks} light />
      {stop && (
        <group position={[x, pavement(x,z), z]}>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.33, 0]}>
            <ringGeometry args={[14, 16, 36]} />
            <meshBasicMaterial color="#ffca55" toneMapped={false} />
          </mesh>
          <mesh position={[0, compact ? 4.2 : 13, 0]}>
            <octahedronGeometry args={[compact ? 1.35 : 5]} />
            <meshBasicMaterial color="#ffcb4a" toneMapped={false} />
          </mesh>
          {!compact && (
            <mesh position={[0, 70, 0]}>
              <cylinderGeometry args={[1, 4, 140, 10]} />
              <meshBasicMaterial color="#ffce76" transparent depthWrite={false} opacity={0.55} />
            </mesh>
          )}
        </group>
      )}
    </>
  );
}

function Stations({ stages, mask }: { stages: number[]; mask: number }) {
  const g = useMemo(() => {
    const posts: Part[] = [],
      lights: Part[] = [],
      tops: Part[] = [];
    jobs.forEach((tasks, i) =>
      tasks.forEach(([, a, b], j) => {
        const s = shores[i],
          x = s.x + a * s.w,
          z = s.z + b * s.d;
        const active = stages[i] > j || !!(mask & (1 << i)),
          col = active ? s.color : "#54606b";
        for (const sign of [-1, 1]) {
          const px = x + sign * 16,
            pz = z + sign * 16;
          posts.push([px, 8, pz, 3, 16, 3, "#503a3c"]);
          lights.push([px, 17, pz, 4, 3, 4, col]);
          if (i === 2) {
            for (let n = -4; n <= 4; n++)
              lights.push([
                x + n * 3.5,
                13 + 0.21 * n * n,
                pz,
                2.4,
                3.7,
                2.4,
                active ? (n % 2 ? "#ffe268" : "#ff3544") : col,
              ]);
            posts.push([x, 21, pz, 36, 1, 1, "#b74936"]);
          } else if (i === 3) {
            for (let n = 0; n < 4; n++) {
              posts.push([px, 2 + 4 * n, pz, 9, 2, 9, "#a5cab5"]);
              lights.push([px, 4 + 4 * n, pz, 7, 2, 7, col]);
            }
          } else if (i === 4) {
            posts.push(
              [px, 23, pz, 4, 42, 4, "#cd633b"],
              [px, 41, pz, 4, 3, 37, "#df9139"],
              [px, 33, pz + 15, 0.5, 16, 0.5, "#43383d"],
            );
            lights.push([px, 24, pz + 15, 6, 5, 7, col]);
          } else if (i === 5) {
            posts.push([px, 28, pz, 1.5, 40, 1.5, "#40576b"]);
            for (let n = 0; n < 4; n++)
              lights.push([px, 18 + 8 * n, pz, 15 - n * 3, 0.9, 2, col]);
          } else {
            tops.push([px, 20, pz, 10, 38, 10, "#853934"]);
            for (let k = 0; k < 5; k++)
              lights.push([px, 39 + k * 4, pz, 5 - k, 3, 5 - k, col]);
          }
        }
      }),
    );
    return { posts, lights, tops };
  }, [stages, mask]);
  return (
    <>
      <Batch items={g.posts} />
      <Batch items={g.lights} light />
      <Batch items={g.tops} shape="roof" />
    </>
  );
}
