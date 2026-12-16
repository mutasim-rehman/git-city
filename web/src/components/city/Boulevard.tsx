"use client";
import { useState, useMemo, useLayoutEffect, useRef, useEffect } from "react";
import * as T from "three";
import { shores } from "@/lib/city/sound";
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
function design(fallen:Set<string>) {
  const poles:{id:string;x:number;z:number}[]=[];
  const stone: Box[] = [],
    light: Box[] = [];
  const cream = "#d4c3a4",
    iron = "#32414a",
    bronze = "#87603b",
    gold = "#ffcf79",
    green = "#377774";
  // Street lamps with cantilever arms, crossing stripes and planted medians.
  for (const s of shores) {
    for (let j = -s.m; j < s.m; j++) {
      const z = s.z + j * s.d;
      for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const x = s.x + sign * 10.18,
            Z = z + 24 + i * 29;
          const id=x+","+Z;
          if(fallen.has(id)){
            stone.push([x+sign*4.4,.34,Z,8.8,.26,.26,iron],[x+sign*8.8,.44,Z,1,.65,.7,cream]);
            continue;
          }
          poles.push({x,z:Z,id});
          stone.push(
            [x, 4.6, Z, 0.26, 9.2, 0.26, iron],
            [x, 1, Z, 0.63, 2, 0.63, iron],
            [x - sign * 1.45, 9, Z, 3.2, 0.25, 0.32, iron],
          );
          light.push([x - sign * 2.9, 8.83, Z, 1.45, 0.24, 0.7, "#fff4ca"]);
          if (j % 2 && i === 1)
            stone.push([x + sign * 0.89, 6.5, Z, 1.65, 3, 0.16, s.color]);
        }
        if (s.x === 0 && Math.abs(z) < 300 && z !== 0) continue;
        if(shores.indexOf(s)>2)for (let i = -4; i <= 4; i++)
          stone.push([
            s.x + 2.1 * i,
            0.14,
            z + sign * 16,
            1.25,
            0.05,
            4.1,
            "#dcd8c6",
          ]);
        stone.push(
          [s.x + sign * 14, 4, z + sign * 15, 0.36, 8, 0.36, iron],
          [s.x + sign * 12, 7.8, z + sign * 15, 5, 0.3, 0.3, iron],
          [s.x + sign * 10, 6.8, z + sign * 15, 1.1, 2.65, 0.9, "#c99934"],
        );
        light.push(
          [s.x + sign * 10, 7.5, z + sign * 15, 0.6, 0.55, 1, "#4f3028"],
          [s.x + sign * 10, 6.1, z + sign * 15, 0.6, 0.55, 1, s.x===0&&z<=-315&&z>=-840?"#233c3c":"#66d4a4"],
        );
      }
    }
  }
  // Crown Park, white stone paths around the reservoir.
  for (const side of [-1, 1]) {
    for (const z of [-314, -4])
      stone.push([side * 77, 0.02, z + 157, 121, 0.06, 296, "#63844c"]);
    stone.push(
      [side * 136, 0.09, 0, 4, 0.08, 616, cream],
      [side * 18, 0.12, 0, 4, 0.09, 616, cream],
    );
    for (let j = -15; j <= 15; j++) {
      const a = (j * Math.PI) / 15;
      stone.push([
        -76 + Math.cos(a) * 54,
        0.24,
        -180 + Math.sin(a) * 98,
        12,
        0.38,
        13,
        cream,
      ]);
    }
  }
  // Raised perennial beds facing the post office and a long reading bench.
  for(let j=0;j<6;j++){
    const z=-185-18*j;
    stone.push([-13,.51,z,4,1.03,12,cream],[-13,1,z,3.65,.22,11.5,"#654534"]);
    for(let k=0;k<23;k++){
      const x=-13+Math.sin(k*14)*1.28,t=z-5+k*.45;
      stone.push([x,1.34,t,1,.75+Math.sin(k)*.4,1.2,k%2?"#337054":"#699541",Math.sin(k)*.37]);
      light.push([x,1.87+.19*Math.sin(k),t,.41,.35,.41,["#ffa035","#e35246","#ffeaba"][k%3]]);
    }
    for(const dz of [-2,2])stone.push([-10,.5,z+dz,1.1,1,.23,iron]);
    for(let n=0;n<3;n++)stone.push([-10.45+n*.39,1,z,.35,.18,5,"#b26539"]);
  }
  // The north clock gate and the fluted Meridian tower.
  for (const side of [-1, 1]) {
    stone.push(
      [side * 24, 24, -692, 11, 48, 11, "#905640"],
      [side * 24, 46, -692, 13, 3, 14, cream],
      [side * 24, 50, -692, 8, 6, 8, green],
    );
    for (let i = -1; i <= 1; i++)
      stone.push([side * 24 + i * 3, 22, -686, 1, 43, 1, cream]);
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) * Math.PI) / 24;
      stone.push([
        side * Math.cos(a) * 19,
        18 + Math.sin(a) * 18,
        -692,
        3,
        5,
        10,
        cream,
        side * a + Math.PI / 2,
      ]);
    }
  }
  stone.push([0, 40, -694, 50, 9, 10, bronze], [0, 45, -694, 52, 2, 11, cream]);
  const x = 65,
    z = -895;
  for (let i = 0; i < 7; i++) {
    const y = [0, 40, 80, 207, 250, 273, 294, 310],
      w = [78, 64, 49, 38, 29, 19, 10][i],
      h = y[i + 1] - y[i];
    stone.push([x, y[i] + h / 2, z, w, h, w, "#9c825d"]);
    for (const sign of [-1, 1])
      for (let j = -4; j <= 4; j++) {
        const a = j * w * 0.105;
        stone.push(
          [x + a, y[i] + h / 2, z + sign * w * 0.5, w * 0.052, h, 1.6, iron],
          [x + sign * w * 0.5, y[i] + h / 2, z + a, 1.6, h, w * 0.052, iron],
        );
      }
    for (let k = 4; k < h; k += 4)
      stone.push([x, y[i] + k, z, w + 2, 0.75, w + 2, cream]);
    light.push([x, y[i + 1], z, w + 2, 1.5, w + 2, gold]);
  }
  stone.push([x, 330, z, 3.2, 45, 3.2, bronze]);
  light.push([x, 359, z, 1, 19, 1, gold]);
  // Theatre Canyon
  for (const sign of [-1, 1])
    for (let j = 0; j < 2; j++) {
      const a = sign * (46 + j * 9),
        b = -840 + (j ? 1 : -1) * 54;
      if (sign > 0 && !j) continue;
      stone.push(
        [a, 49, b, 50, 98, 66, "#403b46"],
        [a, 106, b, 41, 18, 52, iron],
      );
      for (let k = 0; k < 17; k++)
        stone.push([a, 8 + k * 5.2, b, 51, 0.8, 67, "#988472"]);
      for (let k = -3; k <= 3; k++)
        stone.push([a + k * 7, 47, b, 1, 94, 67, "#c49d79"]);
      light.push([a, 7, b, 55, 2, 71, sign === 1 ? "#fe6751" : "#ffd987"]);
    }
  // Four different civic centres.
  for (const sign of [-1, 1])
    for (const j of [-1, 1]) {
      const u = sign * 64,
        v = j * 48;
      for (let n = 0; n < 8; n++) {
        const a = 1120 + u + (n % 4) * 9,
          b = v + (n < 4 ? -9 : 9);
        stone.push(
          [a, 4, b, 8, 8, 16, "#9d4836"],
          [a, 8.2, b, 9, 0.7, 17, cream],
          [a, 3.3, b - j * 9, 8, 1, 3, n % 2 ? green : "#d38746"],
        );
      }
      for (let k = 0; k < 6; k++)
        stone.push([
          -1150 + u,
          4 + k * 7,
          v,
          65 - 7 * k,
          7,
          62 - 7 * k,
          k % 2 ? "#779555" : "#beb39b",
        ]);
      for (let k = 0; k < 12; k++) {
        const ang = k * 0.28;
        stone.push(
          [
            1140 + u + Math.sin(ang) * 8,
            5 + k * 10,
            -840 + v,
            52 - k,
            10,
            49 - k,
            "#466477",
          ],
          [
            1140 + u + Math.sin(ang) * 8,
            10 + k * 10,
            -840 + v,
            54 - k,
            0.86,
            51 - k,
            "#ccddd8",
          ],
        );
      }
      for (let k = 0; k < 6; k++)
        stone.push(
          [-1150 + u, 13, 840 + v + k * 4, 43, 26, 3.6, "#88452e"],
          [-1150 + u, 26, 840 + v + k * 4, 45, 1.2, 4, "#433839"],
        );
      stone.push([-1150 + u, 30, 840 + v, 6, 60, 6, "#7a4330"]);
      // Exchange train shed, repeated vaulted steel ribs.
      for (let k = -8; k <= 8; k++) {
        const a = k * 0.16;
        stone.push([
          u + Math.sin(a) * 39,
          10 + Math.cos(a) * 36,
          840 + v,
          6.6,
          1.6,
          64,
          "#598393",
          -a,
        ]);
        for (let t = -3; t <= 3; t++)
          stone.push([
            u + Math.sin(a) * 39,
            11 + Math.cos(a) * 36,
            840 + v + t * 10,
            6.6,
            2,
            1.4,
            cream,
            -a,
          ]);
      }
      for (const edge of [-1, 1])
        for (let t = -3; t <= 3; t++)
          stone.push([u + edge * 37, 11, 840 + v + t * 10, 2, 22, 2, iron]);
    }
  return { stone, light, poles };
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
  const { stone, light, poles } = useMemo(() => design(fallen), [fallen]);
  useLayoutEffect(()=>{
    const clear=poles.map(({id,x,z})=>{
      const remove=space.add(x,z,.32,.32,9);
      space.poles.set(id,{x,z,fall:()=>setFallen(old=>new Set(old).add(id))});
      return ()=>{remove();space.poles.delete(id)};
    });
    for(let j=0;j<6;j++){
      clear.push(space.add(-13,-185-18*j,2,6,1.1),space.add(-10,-185-18*j,.6,2.5,1.1));
    }
    return ()=>clear.forEach(fn=>fn());
  },[space,poles]);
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
