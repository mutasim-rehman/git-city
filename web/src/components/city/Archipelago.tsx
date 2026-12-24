"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { solid } from "@/ink/build/masonry";
import { drawBeacon } from "@/ink/build/booths";
import { Press } from "@/ink/build/press";
import { pavement } from "@/lib/city/relief";
import { scenery } from "@/lib/city/scenery";
import { Grove } from "@/ink/nature/Grove";
import { sow, type Garden } from "@/ink/nature/garden";
import { shores } from "@/lib/city/sound";
import type { RoadGraph } from "@/game/world/RoadGraph";
import type { CityLayoutResult } from "@/lib/city/layout";
import type { InkStreetManifest } from "./ink/Sites";
import { Boulevard } from "./Boulevard";
import { Calder } from "./Calder";
import { CityFloor } from "./CityFloor";
import { Traffic } from "./Harbour";
import { ChalkRing, Kite, QUARTERS } from "./Kites";
import { jobs } from "./Relay";

/** Plants a car drives over. */
const LOW = new Set<string>(["bush", "flower", "fern", "grass", "reed", "crop"]);
/** The seven quarters: ground, trees, street furniture and everything that marks a mission. */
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
  const { trunks } = useMemo(() => scenery(layout), [layout]);
  useLayoutEffect(() => {
    const clean = trunks.filter((t) => !LOW.has(t[3])).map(([x, z, h, kind]) => { const r = kind === "banyan" ? 1.7 : kind === "palm" || kind === "bougain" ? 0.36 : 0.6; return space.add(x, z, r, r, h * 0.45, "trunk"); });
    return () => clean.forEach((dispose) => dispose());
  }, [space, trunks]);
  const trees = useMemo(() => { const g: Garden = {}; for (const [x, z, h, kind, wide] of trunks) sow(g, kind, x, 0.02, z, h, wide); return g; }, [trunks]);
  return (
    <>
      <Calder space={space} plots={layout.buildings} />
      <CityFloor space={space} />
      <ClockHand turning={!!(mask & 2)} />
      <Traffic mask={mask} quarters={shores.length} />
      <Boulevard space={space} />
      <Stations stages={stages} mask={mask} space={space} />
      <Grove garden={trees} />
      {!cinematic && shores.map(({ x, z }, i) => (
        <Kite key={i} seed={i} at={[x, 0, z]} paint={QUARTERS[i]!} second={mask & (1 << i) ? "#e9ae3c" : "#f0d8ae"} high={target === i ? 70 : 52} least={4.5} tied={target === i} />
      ))}
    </>
  );
}

/** Once Meridian is mended the hand of its great clock turns again. */
function ClockHand({ turning }: { turning: boolean }) {
  const hand = useRef<T.Group>(null);
  useFrame((_, dt) => { if (turning) hand.current!.rotation.z -= dt * 0.65; });
  return (
    <group ref={hand} position={[0, 40.4, -687]}>
      <mesh position={[0, 1.8, 0.75]}>
        <boxGeometry args={[0.3, 4.4, 0.1]} />
        <meshBasicMaterial color="#b8342f" />
      </mesh>
    </group>
  );
}

/** Chevrons painted along the way, with a kite over the place you are going. */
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
    const at: number[] = [];
    let ahead = 0;
    for (let i = 1; i < route.length && ahead < 185; i++) {
      const a = graph.nodes.get(route[i - 1]!)!, b = graph.nodes.get(route[i]!)!, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, n = Math.max(1, Math.ceil(l / 11)), fx = dx / l, fz = dz / l;
      ahead += l;
      for (let j = 0; j < n; j++) {
        const u = a.x + (dx * (j + 0.5)) / n, v = a.z + (dz * (j + 0.5)) / n;
        // Side, then forward. Each arm is one slanted brush mark.
        const p = (s: number, f: number) => { const X = u - fz * s + fx * f, Z = v + fx * s + fz * f; return [X, pavement(X, Z) + 0.2, Z]; };
        for (const e of [-1, 1]) at.push(...p(0, 1.3), ...p(e * 1.7, -0.9), ...p(e * 1.7, -1.75), ...p(0, 1.3), ...p(e * 1.7, -1.75), ...p(0, 0.45));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    return g;
  }, [route, graph]);
  useEffect(() => () => marks.dispose(), [marks]);
  const y = pavement(x, z);
  return (
    <>
      <mesh geometry={marks}><meshBasicMaterial color="#e9a83a" side={T.DoubleSide} toneMapped={false} /></mesh>
      {stop && (
        <>
          <group position={[x, y + 0.22, z]}><ChalkRing radius={compact ? 5 : 15} width={compact ? 0.5 : 1.1} /></group>
          <Kite at={[x, y, z]} paint="#c93c3e" second="#e9ae3c" high={compact ? 7 : 17} least={compact ? 1 : 2.2} />
        </>
      )}
    </>
  );
}

/** Brick lantern posts at the places a quarter needs help. They light up when the job is done. */
function Stations({ stages, mask, space }: { stages: number[]; mask: number; space: import("@/game/airspace").Space }) {
  const posts = useMemo(() => jobs.flatMap((tasks, i) => tasks.flatMap(([, a, b], j) => {
    const s = shores[i]!, x = s.x + a * s.w, z = s.z + b * s.d;
    return [-1, 1].map((e) => ({ x: x + e * 11.4, z: z + e * 11.4, i, lit: stages[i]! > j || !!(mask & (1 << i)) }));
  })), [stages, mask]);
  // One mesh for each pair: a mesh reaches 327 units from its middle at most.
  const pairs = useMemo(() => {
    const g = new T.Group();
    for (let n = 0; n < posts.length; n += 2) {
      const p = new Press();
      for (const { x, z, i, lit } of posts.slice(n, n + 2)) drawBeacon(p, x, z, QUARTERS[i]!, lit);
      g.add(solid(p.done()));
    }
    return g;
  }, [posts]);
  useEffect(() => () => pairs.children.forEach((m) => (m as T.Mesh).geometry.dispose()), [pairs]);
  useLayoutEffect(() => {
    const clear = posts.map(({ x, z }) => space.add(x, z, 0.95, 0.95, 6, "pole", "beacon " + x + "," + z));
    return () => clear.forEach((off) => off());
    // Their places never change, only their light.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [space]);
  return <primitive object={pairs} />;
}
