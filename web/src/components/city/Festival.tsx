"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { LayoutRect } from "@/lib/city/layout";

const sky = `
varying vec3 ray;
uniform float t,weather,day,high,cloud,hour;
float rand(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
}
void main(){
 vec3 d=normalize(ray);
 float h=max(d.y,0.);
 vec3 col=mix(vec3(1.,.56,.34),vec3(.32,.41,.73),smoothstep(.0,.32,h));
 col=mix(col,vec3(.025,.095,.29),smoothstep(.22,.85,h));
 if(weather==1.)col=mix(vec3(1.,.69,.51),vec3(.12,.46,.77),smoothstep(.0,.38,h));
 vec3 sun=normalize(vec3(570.*sin((hour-12.)*.261799),270.+420.*high,-280.));
 float r=length(d-sun);
 col+=vec3(1.,.43,.12)*exp(-r*6.)+vec3(1.,.92,.56)*(1.-smoothstep(.065,.067,r));
 vec2 uv=d.xz/(h+.055)*vec2(1.1,3.)+vec2(t*.012,0.);
 float n=.54*noise(uv)+.29*noise(uv*2.3)+.12*noise(uv*5.5)+.05*noise(uv*13.);
 float mask=smoothstep(.51,.62,n)*smoothstep(.015,.14,h);
 col=mix(col,mix(vec3(1.,.76,.53),vec3(.66,.53,.69),smoothstep(.54,.75,n)),mask*.68);
 col=mix(col,mix(vec3(.69,.83,.93),vec3(.055,.27,.59),smoothstep(.0,.62,h))+.18*n,high);
 col=mix(col,mix(vec3(.43,.51,.61),vec3(.12,.19,.31),smoothstep(.04,.65,h))+.17*n,cloud);
 col=mix(mix(vec3(.039,.057,.125),vec3(.003,.006,.024),smoothstep(.0,.55,h))+.013*n,col,day);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
export function FestivalSky({ radius,weather=0,climate }: {climate:import("./Climate").Climate; radius: number;weather?:number }) {
  const dome = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null);
  const uniforms = useMemo(() => ({ t: { value: 0 },day:{value:1},high:{value:0},hour:{value:17},cloud:{value:0},weather:{value:0} }), []);
  useFrame(({ camera, clock }) => {
    uniforms.day.value=climate.day;uniforms.high.value=climate.high;uniforms.hour.value=climate.hour;uniforms.weather.value=weather;uniforms.cloud.value+=((climate.sky?1:0)-uniforms.cloud.value)*.045;
    dome.current?.position.copy(camera.position);
    if (dome.current)
      dome.current.material.uniforms.t.value = clock.elapsedTime;
  });
  return (
    <mesh ref={dome} renderOrder={-1000} frustumCulled={false}>
      <sphereGeometry args={[radius, 40, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        side={T.BackSide}
        vertexShader={`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={sky}
      />
    </mesh>
  );
}

// Sew panels around a raised keel, including the two contrasting wing tips.
function sail(colors: string[]) {
  const points: number[] = [],
    tints: number[] = [];
  const face = (a: number[], b: number[], c: number[], i: number) => {
    points.push(...a, ...b, ...c);
    const color = new T.Color(colors[i]);
    for (let j = 0; j < 3; j++) tints.push(color.r, color.g, color.b);
  };
  const nose = [0, 3, -1.6],
    stern = [0, -3, 1],
    keel = [0, 0.1, 1.2];
  for (const s of [-1, 1]) {
    const tip = [s * 4, 0.55, 0],
      inner = [s * 2.75, 0.55, 0.38],
      stripe = [s * 2.3, 0.55, 0.5];
    face(nose, tip, inner, 0);
    face(stern, tip, inner, 1);
    face(nose, inner, stripe, 2);
    face(stern, inner, stripe, 2);
    face(nose, stripe, keel, s === 1 ? 1 : 3);
    face(stern, stripe, keel, s === 1 ? 3 : 0);
    face(stern, [s * 0.95, -3.65, 1.45], [0, -3.42, 1.36], 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  return g;
}
const silk = ["#ff3957", "#ff972f", "#fff5cb", "#9c1849"];
const jade = ["#0d546b", "#05dbce", "#fff9be", "#128d99"];
export function Kite({ ghost = false }: { ghost?: boolean }) {
  const geo = useMemo(() => sail(ghost ? jade : silk), [ghost]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial
        side={T.DoubleSide}
        vertexColors
        transparent={ghost}
        opacity={ghost ? 0.48 : 1}
        depthWrite={!ghost}
        toneMapped={false}
      />
    </mesh>
  );
}
export function Festival({ park }: { park: LayoutRect }) {
  const flock = useRef<T.InstancedMesh>(null);
  const geo = useMemo(() => sail(silk), []);
  const tmp = useMemo(() => new T.Object3D(), []);
  useFrame(({ clock }) => {
    const m = flock.current;
    if (!m) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < m.count; i++) {
      const a = i * 2.4,
        range = 65 + ((i * 127) % 650);
      tmp.position.set(
        Math.cos(a) * range + Math.sin(t * 0.62 + i) * 6,
        38 + (i % 9) * 12 + 5 * Math.sin(t + i),
        Math.sin(a) * range,
      );
      tmp.rotation.set(-0.28, Math.sin(i) * 0.8, Math.cos(a + t * 0.6) * 0.5);
      tmp.scale.setScalar(1 + (i % 5) * 0.36);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[0, 0, (park.minZ + park.maxZ) / 2]}>
      <Boulevard />
      <instancedMesh
        ref={flock}
        args={[geo, undefined, 64]}
        frustumCulled={false}
      >
        <meshBasicMaterial
          vertexColors
          side={T.DoubleSide}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}
function Boulevard() {
  const flags = useMemo(() => {
    const p: number[] = [],
      colors: number[] = [];
    const shades = ["#fe4561", "#ffad26", "#0fb8ad", "#fff2bd", "#ca3263"];
    function tri(
      x: number,
      y: number,
      u: number,
      v: number,
      a: number,
      b: number,
      z: number,
      color: string,
    ) {
      p.push(x, y, z, u, v, z, a, b, z);
      const c = new T.Color(color);
      for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b);
    }
    const height = (x: number) => 10.8 + 0.024 * x * x;
    for (let row = -4; row < 4; row++) {
      const z = -30 - row * 56;
      for (let i = 0; i < 20; i++) {
        const x = -11 + i * 1.7,
          u = x + 1.7,
          y = height(x - 6),
          v = height(u - 6);
        tri(x, y, u, v, u, v + 0.09, z, "#41324e");
        tri(x, y, x, y + 0.09, u, v + 0.09, z, "#41324e");
        tri(
          x + 0.08,
          y,
          u - 0.08,
          v,
          x + 0.88,
          (y + v) / 2 - 1.85 + 0.42 * (i % 2),
          z,
          shades[(i + row + 5) % 5],
        );
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    return g;
  }, []);
  return (
    <mesh geometry={flags}>
      <meshBasicMaterial toneMapped={false} side={T.DoubleSide} vertexColors />
    </mesh>
  );
}

// A tiny studio panorama gives the metal and glass a horizon to reflect.
export function DuskReflections({night}:{night:boolean}) {
  const env = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    for (const [i, color] of [
      night?"#19305c":"#6272ba",
      night?"#758abc":"#fff3dc",
      night?"#c38276":"#ffbc97",
      "#242136",
      "#090921",
    ].entries())
      g.addColorStop([0, 0.4, 0.49, 0.52, 1][i], color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 5 === 0 ? "#fff6d9" : "#3e3044";
      ctx.fillRect(i * 7, 58 + 5 * Math.sin(i), 4, 15);
    }
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.mapping = T.EquirectangularReflectionMapping;
    return tex;
  }, [night]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}
