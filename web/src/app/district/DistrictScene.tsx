"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Line } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import type { OrbitControls as Orbit } from "three-stdlib";
import { district, edges, ownerIndex } from "@/lib/district/district";
import {
  CommunityMeshes,
  atlasPlacements,
} from "@/components/city/CommunityMeshes";
import { lazy, Suspense } from "react";
import { residents } from "@/lib/district/district";
import { Landscape } from "./Landscape";

const Room = lazy(() => import("./ProjectRoom"));
function View({
  focus,
  uid,
  revision,
  interior,
}: {
  focus: number | null;
  uid: string | null;
  revision: number;
  interior: boolean;
}) {
  const controls = useRef<Orbit>(null);
  const { size, invalidate } = useThree();
  useLayoutEffect(() => {
    const cam = controls.current?.object;
    if (!(cam instanceof T.OrthographicCamera)) return;
    const b = focus === null ? null : district[focus],
      x = b?.x ?? 0,
      z = b?.z ?? -5;
    const room = b?.workspaces.find((w) => w.uid === uid);
    const y = b
      ? room
        ? 1.1 + (room.start - 0.5) * 1.05
        : b.height * 0.44
      : 14;
    const span = room ? 18 : b ? Math.max(25, b.height * 1.32) : 198;
    cam.zoom = Math.min(
      size.width / (span * (b ? 1 : 1.04)),
      size.height / (b ? span : 110),
    );
    cam.position.set(
      x + (b ? 42 : 43),
      y + (b ? (room ? 19 : 44) : 39),
      z + 153,
    );
    let target = new T.Vector3(x, y, z);
    cam.near = 0.1;
    if (b) {
      const distance = room ? 14 : Math.max(21, b.height * 1.28);
      cam.position.set(x + distance * 0.28, y + distance * 0.3, z + distance);
      cam.near = Math.max(0.1, distance * 0.98 - 7);
    }
    if (interior) {
      target = new T.Vector3(0, 1, 0);
      cam.position.set(9, 7.4, 12);
      cam.near = 0.1;
      cam.zoom = Math.min(size.width / 13, size.height / 10);
    }
    cam.updateProjectionMatrix();
    controls.current?.target.copy(target);
    controls.current?.update();
    invalidate();
  }, [focus, uid, revision, size, invalidate, interior]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      minZoom={0.75}
      maxZoom={70}
      maxPolarAngle={Math.PI * 0.485}
    />
  );
}
function Connections({ selected }: { selected: number }) {
  const paths = useMemo(() => {
    const neighbours = new Map<number, boolean>(),
      b = district[selected];
    for (const e of edges) {
      const a = ownerIndex.get(e.a)!,
        c = ownerIndex.get(e.b)!;
      if (a === selected && c !== a)
        neighbours.set(
          c,
          neighbours.get(c) || e.kind === "reviewed-collaboration",
        );
      if (c === selected && a !== c)
        neighbours.set(
          a,
          neighbours.get(a) || e.kind === "reviewed-collaboration",
        );
      if (neighbours.size >= 8) break;
    }
    return [...neighbours].map(([i, verified]) => {
      const t = district[i];
      return {
        verified,
        points: new T.QuadraticBezierCurve3(
          new T.Vector3(b.x, b.height, b.z),
          new T.Vector3(
            (t.x + b.x) / 2,
            Math.max(b.height, t.height) + 11,
            (b.z + t.z) / 2,
          ),
          new T.Vector3(t.x, t.height, t.z),
        ).getPoints(28),
      };
    });
  }, [selected]);
  return (
    <>
      {paths.map((p, i) => (
        <Line
          key={i}
          points={p.points}
          color={p.verified ? "#9de7dd" : "#ffe089"}
          lineWidth={2}
          dashed={!p.verified}
          dashSize={1}
          gapSize={0.55}
        />
      ))}
    </>
  );
}
interface Props {
  selected: number;
  focus: number | null;
  uid: string | null;
  project: number | null;
  revision: number;
  network: boolean;
  select: (id: number) => void;
  open: (uid: string, project: number) => void;
}
export default function DistrictScene({
  selected,
  focus,
  uid,
  project,
  revision,
  network,
  select,
  open,
}: Props) {
  const b = district[selected];
  const repo =
    uid && project !== null ? residents[uid]?.projects[project] : null;
  return (
    <Canvas
      orthographic
      frameloop="demand"
      shadows
      dpr={[1, 1.5]}
      camera={{ near: 0.1, far: 1200, position: [58, 67, 128] }}
      fallback={
        <p>Use the developer directory to explore this city without WebGL.</p>
      }
    >
      <color attach="background" args={["#ccdce1"]} />
      <fog attach="fog" args={["#c7d9dd", 186, 410]} />
      <hemisphereLight args={["#ffefd3", "#8da296", 1.7]} />
      <directionalLight
        position={[-67, 92, 43]}
        intensity={2.35}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-112}
        shadow-camera-right={112}
        shadow-camera-top={100}
        shadow-camera-bottom={-100}
        shadow-camera-far={250}
        shadow-bias={-0.0004}
      />
      {repo ? (
        <Suspense fallback={null}>
          <Room repo={repo} />
        </Suspense>
      ) : (
        <>
          <Landscape />
          <CommunityMeshes placements={atlasPlacements} select={select} />
          {network && <Connections selected={selected} />}
          {focus !== null &&
            b.windows.map((w) => (
              <mesh
                key={w.uid + w.project}
                position={[b.x + w.x, w.y, b.z + w.z]}
                onClick={(e) => {
                  e.stopPropagation();
                  open(w.uid, w.project);
                }}
              >
                <boxGeometry args={[0.62, 0.59, 0.09]} />
                <meshStandardMaterial
                  color={uid === w.uid ? "#ffe4a0" : "#edb476"}
                  emissive="#faac58"
                  emissiveIntensity={0.4}
                />
              </mesh>
            ))}
        </>
      )}
      <View interior={!!repo} focus={focus} uid={uid} revision={revision} />
    </Canvas>
  );
}
