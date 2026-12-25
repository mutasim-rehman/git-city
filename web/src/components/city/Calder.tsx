"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { Space } from "@/game/airspace";
import { masonry } from "@/ink/build/masonry";
import { AFAR, NEAR, boulders, distant } from "@/ink/land/boulders";
import type { Stone } from "@/ink/land/hills";
import { soil } from "@/ink/land/soil";
import { water as sea } from "@/ink/land/water";
import { STRIDE, type Garden } from "@/ink/nature/garden";
import { Grove } from "@/ink/nature/Grove";
import type { Species } from "@/ink/nature/trees";
import { Turf } from "@/ink/nature/Turf";
import type { Ground } from "@/ink/build/works";
import { passEdges } from "@/lib/city/passEdges";
import { Cascade } from "./Cascade";
import { useCulling } from "./cull";
import { lay, type Tile } from "./lay";
import { landscape } from "./terrainCache";

type Plot = { x: number; z: number; height: number; width: number; depth: number };
/** Heights of the land with the city's buildings added, so the water can mirror both. */
function skyline(plots: Plot[]) {
  const a = landscape().heights.slice();
  for (const b of plots)
    for (let i = -b.width / 2; i < b.width / 2; i += 12)
      for (let j = -b.depth / 2; j < b.depth / 2; j += 12) a[Math.round((b.z + j) / 16 + 256) * 512 + Math.round((b.x + i) / 16 + 256)] = (128 + b.height) / 4;
  const t = new T.DataTexture(a, 512, 512, T.RedFormat);
  // Smooth between samples, so a reflection has a flowing edge.
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** How thick each stem is for its height, and how much of the height can be hit. Low plants are missing on purpose. */
const STEMS: Partial<Record<Species, [number, number]>> = { cedar: [0.027, 0.4], elder: [0.045, 0.4], deodar: [0.026, 0.5], chir: [0.024, 0.5], shade: [0.036, 0.4], banyan: [0.09, 0.4], poplar: [0.022, 0.5], cypress: [0.022, 0.5], palm: [0.02, 0.7], gold: [0.03, 0.4], flame: [0.032, 0.4], blossom: [0.03, 0.4] };
/** Every tree in the hills has a real stem. */
function Stems({ garden, space }: { garden: Garden; space: Space }) {
  useLayoutEffect(() => {
    const off: (() => void)[] = [];
    for (const [kind, [thick, tall]] of Object.entries(STEMS) as [Species, [number, number]][]) {
      const list = garden[kind];
      if (list) for (let i = 0; i < list.length; i += STRIDE) { const h = list[i + 4]!, r = Math.max(0.16, h * thick * 0.86); off.push(space.add(list[i]!, list[i + 2]!, r, r, list[i + 1]! + h * tall, "trunk")); }
    }
    return () => off.forEach((f) => f());
  }, [garden, space]);
  return null;
}

/** Loose rocks and dead wood. Close by they are drawn with care, square by square. Across the land they are plain blocks. */
function Stones({ stones }: { stones: Stone[] }) {
  const { root, near } = useMemo(() => {
    const root = new T.Group(), near: { mesh: T.InstancedMesh; x: number; z: number; reach: number }[] = [], o = new T.Object3D();
    const lay = (shapes: T.BufferGeometry[], side: number, kind: (s: Stone) => number) => {
      const lists = new Map<string, Stone[]>();
      for (const s of stones) { const n = kind(s), k = n + ":" + Math.floor(s[0] / side) + ":" + Math.floor(s[2] / side); if (n >= 0) (lists.get(k) ?? lists.set(k, []).get(k)!).push(s); }
      return [...lists].map(([k, list]) => {
        const m = new T.InstancedMesh(shapes[Number(k[0])]!, masonry(), list.length);
        list.forEach(([x, y, z, w, h, d, turn], i) => { o.position.set(x, y, z); o.rotation.y = turn; o.scale.set(w, h, d); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
        m.receiveShadow = true;
        m.raycast = () => {};
        m.computeBoundingSphere();
        root.add(m);
        return { m, kind: Number(k[0]) };
      });
    };
    for (const { m, kind } of lay(boulders(), 192, (s) => s[7])) { const { center, radius } = m.boundingSphere!; near.push({ mesh: m, x: center.x, z: center.z, reach: radius + NEAR[kind]! }); }
    lay(distant(), 1152, (s) => AFAR[s[7]]!);
    return { root, near };
  }, [stones]);
  useFrame(({ camera: { position: eye } }) => { for (const s of near) s.mesh.visible = Math.hypot(s.x - eye.x, s.z - eye.z) < s.reach; });
  useEffect(() => () => root.children.forEach((m) => (m as T.InstancedMesh).dispose()), [root]);
  return <primitive object={root} />;
}

/** Country roads, bridges, rock walls and gates, with everything on them a car can hit. */
function Works({ works, space }: { works: Ground; space: Space }) {
  const root = useMemo(() => new T.Group(), []), tiles = useMemo<Tile[]>(() => [], []);
  useCulling(useCallback(() => tiles, [tiles]));
  useLayoutEffect(() => {
    const clear = lay(works, root, tiles, space, "country", true), edges = passEdges(), off = [...edges.barriers.map((b) => space.physical.add(b)), ...edges.columns.map(([x, z, r, h]) => space.add(x, z, r, r, h))];
    return () => { clear(); off.forEach((f) => f()); };
  }, [works, root, tiles, space]);
  return <primitive object={root} />;
}

/** The country round the city: hills, water, everything that grows there and the waterfall. */
export function Calder({ space, plots }: { space: Space; plots: Plot[] }) {
  const { tiles, garden, stones, works } = landscape();
  const water = useMemo(() => { const map = skyline(plots); return { map, paint: sea(map) }; }, [plots]);
  useEffect(() => () => { water.map.dispose(); water.paint.dispose(); }, [water]);
  return (
    <>
      {tiles.map(({ soil: ground, sea: wave }, i) => (
        <group key={i}>
          <mesh geometry={ground} material={soil()} receiveShadow />
          {wave && <mesh geometry={wave} material={water.paint} receiveShadow />}
        </group>
      ))}
      <Works works={works} space={space} />
      <Stones stones={stones} />
      <Grove garden={garden} />
      <Stems garden={garden} space={space} />
      <Turf blocks={works.blocks} />
      <Cascade />
    </>
  );
}
