"use client";
import {asphalt} from "./Climate"
import { Calder } from "./Calder";
import { pavement,harbors } from "@/lib/city/relief";
import { Boulevard } from "./Boulevard";
import { jobs } from "./Relay";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as T from "three";
import { shores, crossings } from "@/lib/city/sound";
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
  shape?: "box" | "leaf" | "roof";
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
      castShadow={shape === "leaf"}
      receiveShadow
    >
      {shape === "box" ? (
        <boxGeometry />
      ) : shape === "leaf" ? (
        <icosahedronGeometry args={[0.5, 0]} />
      ) : (
        <cylinderGeometry args={[0.15, 0.5, 1, 8]} />
      )}
      {light ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial flatShading roughness={0.86} onBeforeCompile={shape==="box"?asphalt:undefined} />
      )}
    </instancedMesh>
  );
}

function scenery(layout: CityLayoutResult, mask: number) {
  const stone: Part[] = [],
    leaf: Part[] = [],
    roofs: Part[] = [],
    lamps: Part[] = [];
  const trunks: [number,number,number][]=[];
  const tree = (x: number, z: number, i: number, k: number) => {
    const h = 6.5 + ((((k * 17) % 7) + 7) % 7);
    trunks.push([x,z,h]);
    stone.push([x, h * 0.35, z, 1, h * 0.7, 1, "#704034"]);
    const col =
      i === 2 ? "#ec8273" : i === 6 ? "#c76833" : k % 3 ? "#2b7050" : "#659541";
    if(i===0||i===3)for(let n=0;n<5;n++){
      const a=k*13+n*2.4,r=h*(.29+.06*Math.sin(n+k))
      leaf.push([x+r*Math.cos(a),h*(1.07+.22*Math.sin(a*3)),z+r*Math.sin(a),h*.52,h*.49,h*.55,["#4c803e","#7f9e41","#35654a","#98ae4c","#5b914b"][n]])
    }
    leaf.push(
      [x, h, z, h * 0.77, h * (.84+.19*Math.sin(k)), h * 0.77, col],
      [
        x - 1.9+1.2*Math.sin(k*1.7),
        h * 0.77,
        z - 1.2,
        h * 0.67,
        h * 0.69,
        h * 0.59,
        k % 3 ? "#417945" : "#94b655",
      ],
      [x + 2+.9*Math.cos(k), h * 0.8, z + 2*Math.sin(k), h * 0.62, h * 0.71, h * 0.62, col],
    );
  };
  layout.sectors.forEach(({ rect: r, centerX: x, centerZ: z }, i) => {
    const s = shores[i],
      w = r.maxX - r.minX,
      d = r.maxZ - r.minZ,
      c = s.color;
    const on = mask & (1 << i);
    stone.push(
      [x, -6, z, w, 11.4, d - 40, "#735856"],
      [
        x,
        -0.56,
        z,
        w + 2,
        1,
        d - 40,
        [
          "#7b925a",
          "#afa49a",
          "#ae9985",
          "#a9aaa4",
          "#aea091",
          "#9ca5a8",
          "#987e70",
        ][i],
      ],
    );
    // Crosswalks flank the civic avenue. Leave the central park paths open.
    if(i===0||i===1||i===2){
      for(let row=1-s.m;row<s.m;row++){
        if(i===0&&Math.abs(row)<3&&row!==0)continue
        const corner=z+row*s.d
        for(const side of [-1,1]){
          for(let stripe=-4;stripe<=4;stripe++)
            stone.push([x+stripe*1.9,.138,corner+side*13,1.05,.026,4.1,"#efdcb4"])
          stone.push([x+side*5,.14,corner+side*16.5,8,.03,.38,"#ffefc8"])
          for(const bank of [-1,1]){
            stone.push([x+bank*10.9,.18,corner+side*13,1.65,.08,3.8,"#d3984f"])
          }
        }
      }
    }
    // Break up vacant dock blocks with a planted waterfront park.
    if (i === 4 || i === 1)
      for (let row = -s.m; row < s.m; row++)
        for (let col = -s.n; col < s.n; col++) {
          const u = Math.abs(col + 0.5);
          if (!(
            (i === 4 && row >= 2 && u > 4 - row) ||
            (i === 1 && row === -4 && u > 2)
          ))
            continue;
          const X = x + (col + 0.5) * s.w,
            Z = z + (row + 0.5) * s.d;
          stone.push(
            [X, 0.01, Z, s.w - 20, 0.12, s.d - 20, "#79a268"],
            [X, 0.11, Z, 6, 0.14, s.d - 18, "#e7cc94"],
            [X, 0.12, Z, s.w - 16, 0.14, 5, "#e7cc94"],
          );
          for (let k = 0; k < 44; k++) {
            const dx = Math.sin(k * 45.6) * 51,
              dz = Math.sin(k * 13.2) * 34;
            if (Math.abs(dx) > 7 && Math.abs(dz) > 6)
              tree(X + dx, Z + dz, i, k);
          }
        }
    for (let j = 0; j < 4; j++) {
      const horiz = j % 2 === 0,
        sign = j < 2 ? 1 : -1,
        span = horiz ? w : d;
      if (horiz) continue;
      for (let t = -span / 2 + 22; t < span / 2 - 15; t += 30) {
        if (Math.abs(t) < 24) continue;
        const a = x + (horiz ? t : sign * (w / 2 - 6)),
          b = z + (horiz ? sign * (d / 2 - 6) : t);
        tree(a, b, i, t);
        if (on) lamps.push([a, 2, b, 1, 4, 1, c]);
      }
    }
    for (const sign of [-1, 1]) {
      if (i === 0 || i === 3 || (i === 6 && sign === 1)) continue;
      for (let j = -3; j <= 3; j++)
        if (j !== 0) {
          const len = 38 + Math.abs(31 * Math.sin(j * 13 + i));
          stone.push([
            x + sign * (w / 2 + len / 2 - 4),
            -4,
            z + j * 101,
            len,
            7,
            29,
            "#8d7767",
          ]);
          if ((i + j) % 2 === 0)
            stone.push([
              x + sign * (w / 2 + len / 2 - 6),
              4,
              z + j * 101,
              len * 0.79,
              9,
              23,
              "#875746",
            ]);
        }
    }
    if (!i)
      for (let j = 0; j < 720; j++) {
        const a = Math.sin(j * 38.1) * 132,
          b = Math.sin(j * 7.79) * 304;
        if (
          (Math.abs(a) < 29 && b < -220) ||
          Math.abs(a) < 21 ||
          Math.abs(b) < 22 ||
          ((a + 76) / 56) ** 2 + ((b + 180) / 99) ** 2 < 1
        )
          continue;
        tree(a, b, j % 9 === 0 ? 6 : i, j);
      }
  });
  for (const [k, b] of layout.buildings.entries()) {
    const { x, z, width: w, depth: d, sectorId: i } = b;
    stone.push([x, 0.01, z, w + 3, 0.19, d + 3, "#746056"]);
    if (k % 3 !== 1) tree(x + w * 0.52, z + d * 0.49, i, k);
    if (k % 4 === 0) tree(x - w * 0.51, z - d * 0.49, i, k + 2);
    if (mask & (1 << i)) {
      const side = k % 2 === 0 ? 1 : -1;
      stone.push([
        x + side * w * 0.5,
        4.5,
        z + d * 0.49,
        0.36,
        9,
        0.36,
        "#49343a",
      ]);
      lamps.push([x + side * w * 0.5, 9, z + d * 0.49, 1.7, 2, 1.7, "#ffe09a"]);
    }
  }
  for(const port of harbors){
    const {sign,x,z,path}=port
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
      function deck(side:number,y:number,w:number,h:number,d:number,color:string,lit=false){
        const u=(a.x+b.x)/2+side*dz/len,v=(a.z+b.z)/2-side*dx/len
        ;(lit?lamps:stone).push([u,y,v,w,h,d,color,0,0,yaw])
      }
      deck(0,-1.45,21,3,len+2.1,"#394056")
      deck(0,.1,.24,.045,len*.63,"#fff1c1")
      for(const dir of [-1,1]){
        deck(dir*8.7,.16,2.85,.26,len+2,"#ccb397")
        deck(dir*9.92,1.25,.26,.32,len+2,"#644e43")
        deck(dir*9.92,.72,.33,1.52,.33,"#423f45")
        deck(dir*6.95,.094,.2,.06,len+.4,"#ffdf87")
        if(i%2===0){deck(dir*8.7,3,.19,6,.21,"#323540");deck(dir*8.7,6,.69,.92,.69,"#ffda84",true)}
      }
      if(i%3===0)deck(0,-8,13,15,4,"#76695b")
    }
    for(let i=-2;i<=2;i++){
      const Z=z+i*76,X=x+sign*89
      stone.push([X,-5,Z,127,5,9,"#a57b5c"])
      if(sign>0){
        for(let j=-1;j<=1;j++)for(const dir of [-1,1]){
          const u=X+j*32,v=Z+dir*16
          stone.push([u,-5.8,v,10,3,20,"#f2eadd"],[u,-3.9,v,8,1.5,14,"#2e6777"],[u,-2.86,v,6,1.7,9,"#ffefd1"],[u,9,v,.38,27,.4,"#c6b899"])
          for(let k=0;k<10;k++)stone.push([u+4.8-k*.43,k*1.95+1,v,9-k*.86,2,.22,(i+j)%3?"#ffefcf":"#e4774a"])
        }
      }else{
        stone.push([X,-4,Z,135,9,68,"#7a7167"])
        for(let row=-1;row<=1;row++)for(let j=-3;j<=3;j++)for(let k=0;k<1+Math.abs((row+j+i)%3);k++){
          const u=X+15*j,v=Z+row*17
          stone.push([u,3+5*k,v,14,4.88,6,["#ad4433","#397893","#d98e35","#20756c"][(i+j+k+row+12)%4]])
          for(const dir of [-1,1])stone.push([u+dir*6.7,3+5*k,v,.3,5,6.18,"#493e37"])
        }
        if(i%2===0){
          stone.push([X-48,23,Z,5,46,6,"#d8822b"],[X-48,47,Z,9,5,10,"#eda937"],[X-42,54,Z,5,4,87,"#ed9c2b"],[X-42,38,Z+36,.5,29,.5,"#393b46"],[X-42,23,Z+36,6,3,3,"#ecb04f"])
          for(let j=-3;j<=3;j++)stone.push([X-42,58,Z+j*11,2,12,1,"#ffd45b",j%2?.98:-.98])
        }
      }
    }
  }
  for (const r of layout.roads) {
    if (r.id.startsWith("calder")||r.id.startsWith("pier")) continue;
    const horizontal = r.z1 === r.z2,
      span = r.id.startsWith("span"),
      length = Math.hypot(r.x2 - r.x1, r.z2 - r.z1),
      width = r.width;
    const k = Number(r.id.slice(4)),
      pair = crossings[k];
    const on = span && pair.every((i) => mask & (1 << i));
    const color = span ? shores[pair[1]].color : "#fff2d9";
    function add(
      t: number,
      side: number,
      y: number,
      w: number,
      h: number,
      d: number,
      col: string,
      lit = false,
      angle = 0,
    ) {
      const x = (r.x1 + r.x2) / 2 + (horizontal ? t : side),
        z = (r.z1 + r.z2) / 2 + (horizontal ? side : t);
      (lit ? lamps : stone).push([
        x,
        y,
        z,
        horizontal ? d : w,
        h,
        horizontal ? w : d,
        col,
        horizontal ? 0 : -angle,
        horizontal ? angle : 0,
      ]);
    }
    add(0, 0, span ? -1.43 : -0.12, width, span ? 3 : 0.36, length, "#394056");
    for (let t = -length / 2 + 6; t < length / 2; t += 14)
      add(t, 0, 0.114, 0.28, 0.035, 6, "#fff0bf");
    for (const sign of [-1, 1]) {
      add(0, sign * (width / 2 - 1), 0.095, 0.25, 0.04, length, "#e9d9b9");
      if(!span){
        for(let t=-length/2+34;t<length/2;t+=105){
          add(t,sign*(width/2-1.83),.103,1.04,.046,2.12,"#222c36")
          for(let j=-3;j<=3;j++)add(t+j*.27,sign*(width/2-1.83),.14,.91,.04,.081,"#777779")
        }
        continue
      }
      add(0, sign * 13, 1, 0.75, 2, length, "#e2b880");
      add(0, sign * 13, 2.1, 0.8, 0.32, length, on ? "#62ffde" : color, true);
      for (const end of [-1, 1]) {
        const t = end * length * 0.23;
        add(t, sign * 14, 33, 4, 90, 5, "#ad4936");
        add(t, sign * 14, 77, 5, 3, 6, color, true);
        if (sign === 1) add(t, 0, 59, 31, 4, 5, "#99352b");
        for (let j = -7; j <= 7; j++) {
          const dx = j * length * 0.028;
          add(
            t + dx / 2,
            sign * 14,
            36,
            0.42,
            Math.hypot(68, dx),
            0.42,
            "#ffe4bc",
            false,
            Math.atan2(dx, 68),
          );
        }
      }
    }
  }
  return { stone, leaf, roofs, lamps, trunks };
}

export function Archipelago({
  space,
  stages,
  layout,
  mask,
  night,
  target,
}: {
  space: import("@/game/airspace").Space;
  stages: number[];
  layout: CityLayoutResult;
  mask: number;
  night: boolean;
  target: number;
}) {
  const g = useMemo(() => scenery(layout, mask), [layout, mask]);
  useLayoutEffect(()=>{
    const clean=g.trunks.map(([x,z,h])=>space.add(x,z,.5,.5,h*.7));
    return ()=>clean.forEach(dispose=>dispose());
  },[space,g]);
  const rings = useRef<T.Group>(null);
  useFrame(({ clock }) => {
    rings.current?.children.forEach((m, i) => {
      m.rotation.y = clock.elapsedTime * 0.48;
      m.position.y = 30 + 4 * Math.sin(clock.elapsedTime + i);
    });
  });
  return (
    <>
      <Calder night={night} plots={layout.buildings} />
      <PortLife mask={mask} />
      <Boulevard space={space}/>
      <Stations stages={stages} mask={mask} />
      <Batch items={g.stone} />
      <Batch items={g.leaf} shape="leaf" />
      <Batch items={g.roofs} shape="roof" />
      <Batch items={g.lamps} light />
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
    </>
  );
}

export function Arrival() {
  useFrame(({ camera, clock }) => {
    const a = clock.elapsedTime * 0.018;
    camera.position.set(970 + Math.sin(a) * 390, 700 + Math.sin(a) * 85, 2260);
    camera.lookAt(-135, 35, -380);
  });
  return null;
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
        -5.8 + Math.sin(t * 15) * 0.32,
        v * 1240,
      );
      boat.rotation.y = u > 0 ? 0 : Math.PI;
      boat.rotation.z = Math.cos(t * 14) * 0.06;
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
        {shores.map(({ color }, i) => (
          <group key={i} visible={!!(mask & (1 << i))}>
            <mesh>
              <boxGeometry args={[9, 3, 24]} />
              <meshStandardMaterial color="#243751" />
            </mesh>
            <mesh position={[0, 2, 0]}>
              <boxGeometry args={[8, 2, 20]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, 4, -2]}>
              <boxGeometry args={[6, 3, 11]} />
              <meshStandardMaterial color="#fff4db" />
            </mesh>
            <mesh position={[0, 6, -2]}>
              <boxGeometry args={[7, 1, 12]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, 8, 2]}>
              <boxGeometry args={[0.35, 7, 0.35]} />
              <meshStandardMaterial color="#26374b" />
            </mesh>
            <mesh position={[0, -1, -21]}>
              <boxGeometry args={[7, 0.2, 18]} />
              <meshBasicMaterial transparent opacity={0.36} color="#dcfff8" />
            </mesh>
          </group>
        ))}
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
}: {
  route: string[];
  graph: RoadGraph;
  x: number;
  z: number;
  stop: boolean;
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
          <mesh position={[0, 13, 0]}>
            <octahedronGeometry args={[5]} />
            <meshBasicMaterial color="#ffcb4a" toneMapped={false} />
          </mesh>
          <mesh position={[0, 70, 0]}>
            <cylinderGeometry args={[1, 4, 140, 10]} />
            <meshBasicMaterial color="#ffce76" transparent depthWrite={false} opacity={0.55} />
          </mesh>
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
