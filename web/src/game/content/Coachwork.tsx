"use client";
import {profiles,fleet} from "./vehicleShapes";
import * as T from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { CarVariant } from "./cars";
import type { NpcTraffic } from "../ai/NpcTraffic";

export const paints = [
  "#e53c28",
  "#ffb629",
  "#17a59c",
  "#396ddd",
  "#efe3cc",
  "#29283a",
  "#a74983",
];
export function paintOf(id: CarVariant) {
  try {
    return (
      paints.find((p) => localStorage.getItem("northstar.paint." + id) === p) ??
      paints[profiles[id][9]]
    );
  } catch {
    return paints[profiles[id][9]];
  }
}
const steel = "#b8c7cb",
  ink = "#161d2a",
  rubber = "#191821",
  glass = "#243c52",
  ivory = "#ffebbb";
type Ring = [number, number, number, number, number];
// Independent front and rear rake with quarter-circle shoulder sections.
// Keep the cap separate so roof normals never bleed down the windscreen.
function loft(rows: Ring[], steps=4) {
  const points:number[]=[], faces:number[]=[];
  const count=(steps+1)*4;
  rows.forEach(([y,w,f,b,r],row)=>{
    const base=row*count;
    for(let corner=0;corner<4;corner++){
      const x=(corner===0||corner===3?1:-1)*(w-r);
      const z=corner<2?b-r:f+r;
      for(let i=0;i<=steps;i++){
        const angle=(corner+i/steps)*Math.PI/2;
        points.push(x+r*Math.cos(angle),y,z+r*Math.sin(angle));
      }
    }
    if(row)for(let i=0;i<count;i++){
      const a=base+i,b=base+(i+1)%count;
      faces.push(a-count,a,b-count,b-count,a,b);
    }
  });
  const last=(rows.length-1)*count;
  points.push(...points.slice(last*3));
  for(let i=1;i<count-1;i++)faces.push(last+count,last+count+i+1,last+count+i);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

function coach(id: CarVariant, paint: string, lod = 0) {
  const [w, l, h, H, f, a, b, r, R] = profiles[id],
    classic = id === "cm7",
    sport = id === "cm3",
    utility = id === "cm6",
    taxi = id === "cm4",
    parts: T.BufferGeometry[] = [];
  function add(
    shape: T.BufferGeometry,
    color: string,
    x = 0,
    y = 0,
    z = 0,
    rz = 0,
    rx = 0,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.deleteAttribute("uv");
    g.rotateZ(rz);
    g.rotateX(rx);
    g.translate(x, y, z);
    if(!g.hasAttribute("normal"))g.computeVertexNormals();
    // Pack material properties with the merged surface, one draw per car.
    const finish=color===paint?[.27,.46,.96]:color===steel?[.21,.91,.19]:
      color===rubber?[.92,.01,0]:color===glass?[.135,.54,.54]:
      color===ink?[.51,.14,.03]:[.4,.16,.22];
    const channels=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<channels.length;i+=3)channels.set(finish,i);
    g.setAttribute("finish",new T.BufferAttribute(channels,3));
    const c = new T.Color(color),
      rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    g.setAttribute("color", new T.BufferAttribute(rgb, 3));
    parts.push(g);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    W: number,
    D: number,
    L: number,
    c: string,
    rz = 0,
    rx = 0,
  ) => add(new T.BoxGeometry(W, D, L), c, x, y, z, rz, rx);
  const tyre = (
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    c: string,
  ) =>
    add(
      new T.CylinderGeometry(r, r, d, lod ? 10 : 24),
      c,
      x,
      y,
      z,
      Math.PI / 2,
    );
  const W = w * (classic ? 0.72 : 0.79),
    trim = classic ? steel : ink;
  add(
    loft([
      [0.36, w - 0.28, -l + 0.24, l - 0.24, 0.38],
      [0.51, w-.058, -l+.055, l-.06, .55],
      [0.62, w, -l, l, 0.54],
      [h*.68,w+.018,-l,l,.56],
      [h-.22,w,-l,l,.5],
      [h-.085,w-.049,-l+.12,l-.07,.44],
      [h, w - 0.16, -l + 0.29, l - 0.21, 0.39],
    ],lod?1:6),
    paint,
  );
  if (lod)
    add(
      loft([
        [h, w - 0.2, f, r, 0.24],
        [H - 0.16, W, a, b, 0.21],
      ]),
      glass,
    );
  add(
    loft([
      [H - 0.17, W + 0.06, a - 0.09, b + 0.09, 0.22],
      [H-.045,W-.016,a-.012,b+.014,.29],
      [H, W - 0.13, a + 0.13, b - 0.12, 0.28],
    ]),
    classic ? ivory : paint,
  );
  box(0, 0.52, 0, w * 1.94, 0.28, l * 1.89, ink);
  box(0, 0.95, -l - 0.03, w * 1.05, 0.48, 0.12, ink);
  box(0, h * 0.69, l + 0.025, w * 1.61, 0.39, 0.08, trim);
  for (const s of [-1, 1]) {
    for (const z of [-l * 0.625, l * 0.615]) {
      // Flared wheel housing follows the tyre and folds into the shoulder.
      if (lod !== 2) {
        const arch = new T.TorusGeometry(
          R + 0.09,
          0.135,
          5,
          lod ? 7 : 16,
          Math.PI,
        );
        arch.rotateY(Math.PI / 2);
        add(arch, utility ? ink : paint, s * (w + 0.09), R, z);
        const cap = new T.CylinderGeometry(
          R + 0.1,
          R + 0.1,
          0.65,
          16,
          1,
          true,
          0,
          Math.PI,
        );
        add(cap, paint, s * (w - 0.22), R, z, Math.PI / 2);
      }
      tyre(s * (w - 0.13), R, z, R, 0.58, rubber);
      if (lod === 2) continue;
      tyre(s * (w + 0.17), R, z, R * 0.69, 0.06, classic ? ivory : steel);
      tyre(s * (w + 0.21), R, z, R * 0.53, 0.055, ink);
      if (!lod) {
        for(const [size,width,c] of [[.89,.022,"#292a30"],[.685,.035,steel],[.53,.023,"#606776"]] as const)
          add(new T.TorusGeometry(R*size,width,6,36).rotateY(Math.PI/2),c,s*(w+.211),R,z);
        box(s*(w+.238),R+.04,z+.29,.06,.43,.17,"#b73b20");
      }
      if (!lod)
        for (let j = 0; j < 6; j++)
          box(
            s * (w + 0.25),
            R,
            z,
            0.07,
            R * 0.99,
            0.085,
            steel,
            0,
            (j * Math.PI) / 6,
          );
      tyre(s * (w + 0.26), R, z, 0.185, 0.1, classic ? steel : paint);
    }
    box(s * w * 0.635, h - 0.47, -l - 0.04, w * 0.35, 0.25, 0.12, ivory);
    box(s * w * 0.59, h * 0.69, l + 0.085, w * 0.41, 0.235, 0.08, "#fa1e28");
    if (lod === 2) continue;
    box(s * (w - 0.22), h + 0.015, (r + f) / 2, 0.085, 0.09, r - f, steel);
    for (const [lower, upper] of [
      [f, a],
      [r, b],
      [(a + b) / 2, (a + b) / 2],
    ]) {
      const dz = upper - lower,
        dy = H - h - 0.1;
      const start = new T.Vector3(s * (w - 0.25), h, lower),
        end = new T.Vector3(s * W, H - 0.1, upper);
      const g = new T.BoxGeometry(0.14, 0.17, Math.hypot(dy, dz, w - 0.25 - W));
      g.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          end.clone().sub(start).normalize(),
        ),
      );
      add(
        g,
        lower === f || lower === r ? paint : trim,
        ...start.lerp(end, 0.5).toArray(),
      );
    }
    if (lod) continue;
    add(new T.SphereGeometry(1,14,9).scale(.32,.16,.24),paint,s*(w+.09),h+.21,f+.63);
    box(s*(w-.04),h+.11,f+.59,.28,.085,.12,ink);
    box(s*(w+.01),h-.23,.31,.056,.045,l*1.41,steel);
    box(s*w*.595,h*.69,l+.139,w*.415,.055,.057,"#ffe2a6");
    for(let j=0;j<3;j++)
      box(s*(w*.57+j*.135),h-.465,-l-.148,.079,.156,.039,steel);
    box(s * (w + 0.035), h + 0.22, f + 0.83, 0.33, 0.155, 0.035, steel);
    box(s * (w + 0.025), 0.93, 0.67, 0.025, 0.91, 0.033, ink);
    box(s * (w + 0.025), 0.93, f + 0.31, 0.025, 0.96, 0.036, ink);
    box(s * w, h - 0.33, 0.3, 0.08, 0.095, 0.56, steel);
    box(s * w, 0.56, 0, 0.12, 0.18, l * 1.08, trim);
    tyre(s * (w + 0.02), R, l * 0.615, R * 0.18, 0.03, steel);
    for (let i = 0; i < 3; i++)
      box(s * (0.32 + i * 0.21), h * 0.69, l + 0.087, 0.088, 0.28, 0.06, ink);
    for(const off of (sport||id==="cm1"?[-.19,.19]:[0])){
      const x=s*(1.25+off)
      for(const [size,z,mat] of [[.178,.12,steel],[.129,.16,ink]] as const)
        add(new T.CylinderGeometry(size,size,.28,12).rotateX(Math.PI/2),mat,x,.44,l+z)
    }
    box(s*1.12,.69,l+.115,.54,.072,.08,"#ed4d32")
    for(let j=1;j<4;j++)box(s*j*.23,.39,l+.08,.05,.31,.47,trim)
    if (classic)
      for (const z of [-l * 0.625, l * 0.615])
        add(
          loft([
            [0.61, 0.44, -1.47, 1.47, 0.22],
            [1.74, 0.39, -0.95, 0.95, 0.29],
            [1.87, 0.24, -0.71, 0.71, 0.13],
          ]),
          paint,
          s * (w - 0.28),
          0,
          z,
        );
    if (sport || id === "cm1")
      box(
        s * 0.36,
        h + 0.022,
        (f - l + 0.35) / 2,
        0.41,
        0.045,
        l + f - 0.35,
        ink,
      );
    if (utility)
      box(s * 1.15, H + 0.09, (b + a) / 2, 0.125, 0.2, b - a - 0.44, steel);
  }
  if (taxi) {
    box(0, H + 0.24, 0, 1.55, 0.46, 0.68, ivory);
    for (let i = -3; i <= 3; i += 2)
      box(i * 0.2, H + 0.24, 0.35, 0.16, 0.22, 0.04, ink);
  }
  if (!lod) {
    for(let j=-2;j<=2;j++)box(0,.95+.085*j,-l-.102,w*.96,.026,.042,classic?steel:"#455162");
    box(0,1,-l-.15,.24,.14,.045,steel);
    // Shadowed parcel shelf, dash binnacle, wheel and instrument rings.
    box(0,h+.064,(r+f)/2,w*1.72,.092,r-f-.19,ink);
    box(-.72,h+.29,-1.39,1.08,.34,.46,ink);
    for(const dx of [-.23,.23]){
      for(let k=-5;k<=5;k++){
        const a=k*.395;
        box(-.72+dx+.106*Math.sin(a),h+.34+.106*Math.cos(a),-1.132,.008,k%2?.027:.041,.012,k>3?"#ea5531":"#b9ddd5",-a);
      }
      add(new T.TorusGeometry(.139,.017,5,24),"#a5dbe7",-.72+dx,h+.34,-1.15);
      box(-.72+dx,h+.35,-1.127,.022,.165,.02,"#f26a42",dx*3);
    }
    add(new T.TorusGeometry(.39,.053,9,32),rubber,-.72,h+.34,-1.03,0,-.23);
    box(-.72,h+.34,-1.025,.76,.084,.085,steel);
    box(-.72,h+.34,-1.005,.27,.22,.12,ink);
    box(.22,h+.26,-1.34,.64,.33,.16,rubber);
    box(.22,h+.26,-1.254,.56,.255,.025,"#204352");
    for(const s of [-1,1])for(let k=0;k<5;k++)
      box(.22+s*.49,h+.15+k*.043,-1.27,.21,.013,.11,steel);
    for(let k=0;k<7;k++)box(.22,h+.17+k*.023,-1.238,.39-.032*k,.006,.009,"#6ccbc0");
    box(0, 0.81, l + 0.11, 1.01, 0.41, 0.07, ivory);
    box(0, 0.82, l + 0.16, 0.66, 0.13, 0.035, ink);
    for (const s of [-1, 1]) box(0, 0.65, s * l, w * 1.76, 0.16, 0.19, trim);
    if (id === "cm1" || classic) {
      box(0, h + 0.08, l - 0.45, w * 1.75, 0.15, 0.51, classic ? steel : ink);
      for (const side of [-1, 1])
        box(
          side * 0.36,
          h + 0.024,
          (l + r - 0.3) / 2,
          0.41,
          0.058,
          l - r - 0.29,
          classic ? paint : ink,
        );
    }
    if (sport || id === "cm5") {
      for (const s of [-1, 1])
        box(s * 1.15, h + 0.25, l - 0.46, 0.12, 0.59, 0.22, ink);
      box(0, h + 0.58, l - 0.46, 3.93, 0.135, 0.54, paint);
    }
    if (classic)
      for (let j = -6; j <= 6; j++)
        box(j * 0.13, 1, -l - 0.12, 0.054, 0.68, 0.08, steel);
  }
  return mergeGeometries(parts)!;
}
const finish = new T.MeshPhysicalMaterial({
  vertexColors:true,clearcoat:1,clearcoatRoughness:.135,envMapIntensity:1.22,
});
finish.onBeforeCompile=shader=>{
  shader.vertexShader="attribute vec3 finish; varying vec3 surfaceFinish;\n"+
    shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n surfaceFinish=finish;");
  shader.fragmentShader="varying vec3 surfaceFinish;\n"+shader.fragmentShader
    .replace("#include <roughnessmap_fragment>","float roughnessFactor=surfaceFinish.x;")
    .replace("#include <metalnessmap_fragment>","float metalnessFactor=surfaceFinish.y;")
    .replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\n material.clearcoat*=surfaceFinish.z;");
};
export function Motor({
  id,
  color,
  brake, damage=0,
}: {
  damage?:number;
  id: CarVariant;
  color?: string;
  brake?: React.RefObject<boolean>;
}) {
  const paint = color ?? paintOf(id),
    body = useMemo(() => {
      const geometry=coach(id,paint);
      if(damage>0){
        const vertices=geometry.getAttribute("position"),length=profiles[id][1];
        for(let i=0;i<vertices.count;i++){
          const z=vertices.getZ(i);
          if(z < -length*.74){
            const x=vertices.getX(i),y=vertices.getY(i);
            const dent=(-z-length*.74)*damage*.004;
            vertices.setZ(i,z+dent*(1+.24*Math.sin(x*5+y*4)));
            vertices.setY(i,y+dent*.31*Math.sin(x*4-y));
            const finish=geometry.getAttribute("finish");
            finish.setX(i,Math.min(1,finish.getX(i)+dent));
            finish.setZ(i,finish.getZ(i)*.23);
          }
        }
        geometry.computeVertexNormals();
      }
      return geometry;
    }, [id,paint,damage]);
  const [w, l, h, H, f, a, b, r] = profiles[id],
    tail = useRef<T.MeshBasicMaterial>(null);
  useFrame(() => {
    if (tail.current)
      tail.current.color.set(brake?.current ? "#ff8d76" : "#fa1424").multiplyScalar(brake?.current?4:1.55);
  });
  const windows = useMemo(() => {
    const W = w * (id === "cm7" ? 0.72 : 0.79);
    const g = loft([
      [h, w - 0.2, f, r, 0.24],
      [H - 0.16, W, a, b, 0.21],
    ]);
    return g;
  }, [id, w, h, H, f, a, b, r]);
  return (
    <group>
      <mesh geometry={windows}>
        <meshStandardMaterial
          color="#142a38" metalness={.42} envMapIntensity={1.55}
          transparent
          depthWrite={false} opacity={0.79}
          roughness={0.105}
        />
      </mesh>
      <mesh geometry={body} material={finish} castShadow receiveShadow />
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.168, 0]}
        scale={[w * 1.26, l * 1.05, 1]}
      >
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial
          color="#190f23"
          transparent
          opacity={0.48}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, h * 0.69, l + 0.14]}>
        <boxGeometry args={[w * 1.45, 0.1, 0.05]} />
        <meshBasicMaterial ref={tail} toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * w * 0.635, h - 0.47, -l - 0.12+damage*.00104*l]}>
            <boxGeometry args={[w * 0.32, 0.19, 0.07]} />
            <meshBasicMaterial color={damage>65?"#524546":"#fff5cc"} toneMapped={false} />
          </mesh>
          <mesh position={[s * 0.77, h + (H - h) * 0.27, (a + b) / 2]}>
            <boxGeometry args={[0.83, (H - h) * 0.64, 0.36]} />
            <meshStandardMaterial color="#693c29" />
          </mesh>
          <mesh position={[s * 0.77, h + (H - h) * 0.68, (a + b) / 2]}>
            <boxGeometry args={[0.61, 0.29, 0.33]} />
            <meshStandardMaterial color="#bc7043" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, h + 0.13, (f + a) / 2]}>
        <boxGeometry args={[w * 1.45, 0.25, 0.7]} />
        <meshStandardMaterial color={ink} />
      </mesh>
    </group>
  );
}

export function Fleet({
  traffic,
  radius,
}: {
  traffic: NpcTraffic;
  radius: number;
}) {
  const models = useMemo(() => fleet.map(id=>coach(id,paints[profiles[id][9]],1)),[]);
  // A fixed fleet of at most 20 cars shares six geometries. The same pose is
  // used by the narrow phase, avoidance, camera clipping and presentation.
  const group=useRef<T.Group>(null);
  useFrame(({camera})=>{
    traffic.getCars().forEach(({vehicle:v},i)=>{
      const mesh=group.current!.children[i];
      mesh.position.set(v.position.x,v.position.y-1.4,v.position.z);
      mesh.rotation.y=v.yaw;
      mesh.visible=v.position.distanceToSquared(camera.position)<=radius*radius;
    });
  });
  return <group ref={group}>{traffic.getCars().map(({id})=>
    <mesh key={id} geometry={models[id%fleet.length]} material={finish} castShadow receiveShadow/>
  )}</group>;
}
