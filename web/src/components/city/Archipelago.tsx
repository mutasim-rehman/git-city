"use client";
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
    items.forEach(([x, y, z, w, h, d, col, rx = 0, rz = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, 0, rz);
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
        <icosahedronGeometry args={[0.5, 1]} />
      ) : (
        <cylinderGeometry args={[0.15, 0.5, 1, 8]} />
      )}
      {light ? (
        <meshBasicMaterial toneMapped={false} />
      ) : (
        <meshStandardMaterial flatShading roughness={0.86} />
      )}
    </instancedMesh>
  );
}

function scenery(layout: CityLayoutResult, mask: number) {
  const stone: Part[] = [],
    leaf: Part[] = [],
    roofs: Part[] = [],
    lamps: Part[] = [];
  const tree = (x: number, z: number, i: number, k: number) => {
    const h = 7 + ((((k * 17) % 7) + 7) % 7);
    stone.push([x, h * 0.35, z, 1, h * 0.7, 1, "#704034"]);
    const col =
      i === 2 ? "#ec8273" : i === 6 ? "#c76833" : k % 3 ? "#2b7050" : "#659541";
    leaf.push(
      [x, h, z, h * 0.77, h * 0.93, h * 0.77, col],
      [
        x - 1.9,
        h * 0.77,
        z - 1.2,
        h * 0.67,
        h * 0.69,
        h * 0.59,
        k % 3 ? "#417945" : "#94b655",
      ],
      [x + 2, h * 0.8, z + 2, h * 0.62, h * 0.71, h * 0.62, col],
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
  for (const r of layout.roads) {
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
      if (!span) continue;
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
  // Overlapping headlands with clusters of buildings on the opposite bank.
  for (let i = 0; i < 180; i++) {
    const a = (i * Math.PI) / 90,
      x = Math.cos(a) * (2510 + 93 * Math.sin(a * 9)),
      z = Math.sin(a) * (2190 + 104 * Math.cos(a * 7));
    const hill = 45 + 95 * Math.pow(Math.sin(5 * a), 4) + 35 * Math.cos(17 * a);
    leaf.push([x, -24, z, 530, hill + 75, 510, "#4a6664"]);
    for (let j = 0; j < 6; j++) {
      const h =
        11 +
        Math.abs(Math.sin(i * 93 + j * 41)) ** 4 *
          (24 + 98 * Math.cos(a * 7) ** 8);
      stone.push([
        x * 0.95 + j * 21,
        h * 0.5 - 6,
        z * 0.95 + Math.cos(j * 43) * 54,
        18 + j * 2,
        h,
        28,
        "#677380",
      ]);
    }
  }
  return { stone, leaf, roofs, lamps };
}

function Tide({ night }: { night: boolean }) {
  const mat = useRef<T.ShaderMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.uniforms.t.value = clock.elapsedTime;
  });
  const uniforms = useMemo(
    () => ({ t: { value: 0 }, dark: { value: night ? 1 : 0 } }),
    [night],
  );
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -7, 0]}>
      <planeGeometry args={[13000, 13000]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={`varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`}
        fragmentShader={`
 uniform float t,dark;varying vec3 p;
 void main(){
 vec3 v=normalize(cameraPosition-p);
 float w=sin(p.z*.73+sin(.29*p.x+t)+t*1.7)+.5*sin(p.x*.58+p.z*1.53-t*2.);
 w*=1.-smoothstep(180.,900.,distance(p,cameraPosition));
 float rim=pow(1.-abs(v.y),4.);
 vec3 sea=mix(vec3(.012,.24,.29),vec3(.36,.49,.62),rim)+.038*w;
 float sun=pow(max(0.,dot(normalize(v.xz),normalize(vec2(.27,1.)))),38.);
 sea+=vec3(1.,.56,.23)*sun*(.24+smoothstep(.86,1.43,w));
 sea=mix(sea,vec3(.95,.54,.34),smoothstep(650.,2400.,distance(p,cameraPosition)));
 gl_FragColor=vec4(sea*mix(1.,.13,dark),1.);
 #include <colorspace_fragment>
 }`}
      />
    </mesh>
  );
}
export function Archipelago({
  stages,
  layout,
  mask,
  night,
  target,
}: {
  stages: number[];
  layout: CityLayoutResult;
  mask: number;
  night: boolean;
  target: number;
}) {
  const g = useMemo(() => scenery(layout, mask), [layout, mask]);
  const rings = useRef<T.Group>(null);
  useFrame(({ clock }) => {
    rings.current?.children.forEach((m, i) => {
      m.rotation.y = clock.elapsedTime * 0.48;
      m.position.y = 30 + 4 * Math.sin(clock.elapsedTime + i);
    });
  });
  return (
    <>
      <Tide key={String(night)} night={night} />
      <PortLife mask={mask} />
      <Boulevard />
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
    camera.position.set(784 + Math.sin(a) * 135, 287 + Math.sin(a) * 48, -30);
    camera.lookAt(-140, 91, -836);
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
        v * 1500,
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
    for (let i = 1; i < route.length; i++) {
      const a = graph.nodes.get(route[i - 1])!,
        b = graph.nodes.get(route[i])!;
      const dx = b.x - a.x,
        dz = b.z - a.z,
        n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 10));
      for (let j = 0; j < n; j++)
        items.push([
          a.x + (dx * j) / n,
          0.27,
          a.z + (dz * j) / n,
          dx ? 4 : 1,
          0.075,
          dz ? 4 : 1,
          "#ffd34f",
        ]);
    }
    return items;
  }, [route, graph]);
  return (
    <>
      <Batch items={marks} light />
      {stop && (
        <group position={[x, 0, z]}>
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
            <meshBasicMaterial color="#ffce76" transparent opacity={0.55} />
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
