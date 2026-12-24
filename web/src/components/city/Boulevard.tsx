"use client";
import { masonry } from "@/ink/build/masonry";
import { lamppost, lampFar, signal, signalFar } from "@/ink/build/props";
import { useCulling, type Piece } from "./cull";
import { useFrame } from "@react-three/fiber";
import { model } from "@/ink/build/stamp";
import { shine } from "@/ink/lamplight";
import {parked,profiles} from "@/game/content/vehicleShapes";
import {Motor} from "@/game/content/Coachwork";
import {design} from "@/lib/city/design";
import { useCallback, useState, useMemo, useLayoutEffect, useEffect } from "react";
import * as T from "three";

type Post = { x: number; z: number; yaw: number; tilt?: number };
type Stand = Piece & { fine: T.InstancedMesh; plain: T.InstancedMesh };
/** Iron posts, stamped from one printed model. Each stretch of street is its own set, in full close by and in a few strokes further off. */
function Posts({ at, draw, far }: { at: Post[]; draw: Parameters<typeof model>[0]; far: Parameters<typeof model>[0] }) {
  const root = useMemo(() => new T.Group(), []);
  const sets = useMemo<Stand[]>(() => [], []);
  const shapes = useMemo(() => [model(draw), model(far)], [draw, far]);
  useCulling(useCallback(() => sets, [sets]));
  useEffect(() => () => shapes.forEach((g) => g.dispose()), [shapes]);
  useLayoutEffect(() => {
    const stretches = new Map<string, Post[]>(), o = new T.Object3D();
    for (const p of at) {
      const k = Math.floor(p.x / 200) + "," + Math.floor(p.z / 200), list = stretches.get(k);
      if (list) list.push(p);
      else stretches.set(k, [p]);
    }
    for (const list of stretches.values()) {
      const group = new T.Group(), centre = new T.Vector3(0, 4.5, 0);
      for (const p of list) centre.add(new T.Vector3(p.x / list.length, 0, p.z / list.length));
      const stamp = (g: T.BufferGeometry, shadow: boolean): T.InstancedMesh => {
        const m: T.InstancedMesh = new T.InstancedMesh(g, masonry(), list.length);
        list.forEach(({ x, z, yaw, tilt = 0 }, i) => {
          o.position.set(x, tilt ? 0.25 : 0.1, z);
          o.rotation.set(0, yaw, tilt, "YXZ");
          o.updateMatrix();
          m.setMatrixAt(i, o.matrix);
        });
        m.frustumCulled = false;
        m.castShadow = shadow;
        m.receiveShadow = true;
        m.raycast = () => {};
        group.add(m);
        return m;
      };
      const fine = stamp(shapes[0]!, true), plain = stamp(shapes[1]!, false);
      sets.push({ group, centre, radius: 10 + Math.max(...list.map((p) => Math.hypot(p.x - centre.x, p.z - centre.z))), fine, plain });
      root.add(group);
    }
    return () => { for (const s of sets.splice(0)) { s.group.removeFromParent(); s.fine.dispose(); s.plain.dispose(); } };
  }, [at, shapes, sets, root]);
  useFrame(({ camera: { position: eye } }) => {
    for (const s of sets) {
      s.fine.visible = eye.distanceTo(s.centre) < s.radius + 70;
      s.plain.visible = !s.fine.visible;
    }
  });
  return <primitive object={root} />;
}
export function Boulevard({space}:{space:import("@/game/airspace").Space}) {
  const [fallen,setFallen]=useState(()=>new Set<string>());
  const { poles, down, signals } = useMemo(() => design(fallen), [fallen]);
  const posts = useMemo(() => {
    const yaw = Math.PI / 2;
    return {
      all: [...poles.map(({ x, z }): Post => ({ x, z, yaw })), ...down.map(({ x, z, sign }): Post => ({ x, z, yaw: 0, tilt: (-sign * Math.PI) / 2.06 }))],
      signals: signals.map(([x, z, sign]): Post => ({ x: x - sign * 1.2, z, yaw: sign > 0 ? 0 : Math.PI })),
    };
  }, [poles, down, signals]);
  useEffect(() => shine("avenue", poles.map(({ x, z }) => [x - Math.sign(x) * 1.2, 0, z, 14, 1.1, 1])), [poles]);
  useLayoutEffect(()=>{
    const clear=poles.map(({id,x,z})=>{
      const remove=space.add(x,z,.315,.315,9,"pole",id);
      space.poles.set(id,{x,z,fall:()=>setFallen(old=>new Set(old).add(id))});
      return ()=>{remove();space.poles.delete(id)};
    });
    for(const {x,z,id} of parked){
      const [w,d,,h]=profiles[id];
      clear.push(space.add(x,z,w,d,h,"npc","parked "+id));
    }
    for(const [x,z,sign] of signals)clear.push(space.add(x-sign*1.2,z,.24,.24,8,"pole"));
    return ()=>clear.forEach(fn=>fn());
  },[space,poles,signals]);
  return (
    <>
      <Posts at={posts.all} draw={lamppost} far={lampFar} />
      <Posts at={posts.signals} draw={signal} far={signalFar} />
      {parked.map(({x,z,id})=><group key={id} position={[x,.11,z]} rotation-y={Math.PI}>
        <Motor id={id} lightsOn={false}/>
      </group>)}
    </>
  );
}
