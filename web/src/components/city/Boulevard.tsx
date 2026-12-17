"use client";
import {design} from "@/lib/city/design";
import { useState, useMemo, useLayoutEffect, useRef, useEffect } from "react";
import * as T from "three";

type Box = [number, number, number, number, number, number, string, number?];
function DistrictKit({ parts, lit = false }: { parts: Box[]; lit?: boolean }) {
  const ref = useRef<T.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!,
      o = new T.Object3D(),
      c = new T.Color();
    parts.forEach(([x, y, z, w, h, d, t, a = 0], i) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.rotation.z = a;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(t));
    });
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
    m.computeBoundingSphere();
  }, [parts]);
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, parts.length]}
      receiveShadow
    >
      <boxGeometry />
      {lit ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial roughness={0.79} />
      )}
    </instancedMesh>
  );
}
function Poster({
  i,
  x,
  z,
  angle,
}: {
  i: number;
  x: number;
  z: number;
  angle: number;
}) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 384;
    c.height = 640;
    const ctx = c.getContext("2d")!;
    const colors = [
      "#ff513e",
      "#1948db",
      "#fdac26",
      "#00675c",
      "#ab2c65",
      "#20233b",
    ];
    ctx.fillStyle = colors[i % 6];
    ctx.fillRect(0, 0, 384, 640);
    ctx.fillStyle = "#fff1c9";
    ctx.textAlign = "center";
    ctx.font = "bold 26px monospace";
    ctx.fillText("NORTHSTAR   /   0" + (i + 1), 192, 55);
    ctx.strokeStyle = "#fff4c8";
    ctx.lineWidth = 5;
    for (let j = 0; j < 13; j++) {
      ctx.beginPath();
      ctx.ellipse(192, 290, 25 + 10 * j, 160, (i + j) * 0.15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = "900 88px Arial";
    ctx.fillText(
      ["JAZZ", "METRO", "NOVA", "RIVER", "NEON", "LUNA"][i % 6],
      192,
      548,
      354,
    );
    ctx.font = "bold 23px monospace";
    ctx.fillText("MERIDIAN   •   TONIGHT", 192, 601);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    return texture;
  }, [i]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[x, 35, z]} rotation-y={angle}>
      <planeGeometry args={[30, 50]} />
      <meshBasicMaterial map={map} toneMapped={false} side={T.DoubleSide} />
    </mesh>
  );
}
export function Boulevard({space}:{space:import("@/game/airspace").Space}) {
  const [fallen,setFallen]=useState(()=>new Set<string>());
  const { stone, light, poles, structures } = useMemo(() => design(fallen), [fallen]);
  useLayoutEffect(()=>{
    const clear=poles.map(({id,x,z})=>{
      const remove=space.add(x,z,.315,.315,9,"pole",id);
      space.poles.set(id,{x,z,fall:()=>setFallen(old=>new Set(old).add(id))});
      return ()=>{remove();space.poles.delete(id)};
    });
    for(const [x,,z,w,h,d] of structures)clear.push(space.add(x,z,w/2,d/2,h,w<1?"pole":"building"));
    for(let j=0;j<6;j++){
      clear.push(space.add(-13,-185-18*j,2,6,1.1,"planter"),space.add(-10.06,-185-18*j,.565,2.5,1.09,"bench"));
    }
    return ()=>clear.forEach(fn=>fn());
  },[space,poles,structures]);
  return (
    <>
      <DistrictKit parts={stone} />
      <DistrictKit parts={light} lit />
      <mesh position={[-76, 0.5, -180]} scale={[51, 1, 95]}>
        <cylinderGeometry args={[1, 1, 0.13, 48]} />
        <meshStandardMaterial
          color="#3b8591"
          roughness={0.18}
          metalness={0.45}
        />
      </mesh>
      {[-1, 1].flatMap((s, i) => [
        <Poster key={i} x={s * 54} z={-751} angle={0} i={i} />,
        <Poster
          key={i + 3}
          x={s * 28}
          z={-785}
          angle={(-s * Math.PI) / 2}
          i={i + 2}
        />,
        <Poster key={i + 6} x={s * 46} z={-860} angle={0} i={i + 4} />,
      ])}
    </>
  );
}
