"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { LayoutRect } from "@/lib/city/layout";
import { PALETTE } from "@/lib/city/palette";

import { atmosphere } from "@/lib/city/atmosphere";
import { grain } from "./Surfaces";

// Draw the dome after opaque geometry. Cloud detail uses filtered octaves
// from the shared periodic atlas instead of hashing every corner per pixel.
const sky = `
varying vec3 ray;
uniform float t,day,high,cloud;
uniform vec3 sun,moon,horizon;
uniform sampler2D grain;
float field(vec2 p){
 return .63*texture2D(grain,p).a+.26*texture2D(grain,p*2.47+.22).a
       +.11*texture2D(grain,p*6.31-.36).a;
}
void main(){
 vec3 d=normalize(ray);
 float h=max(d.y,0.);
 float toward=max(0.,dot(d,sun));
 float lunar=max(0.,dot(d,moon));
 vec3 zenith=mix(vec3(.106,.194,.382),vec3(.042,.168,.434),high);
 vec3 mid=mix(vec3(.388,.441,.635),vec3(.182,.415,.719),high);
 vec3 clear=mix(mid,zenith,smoothstep(.14,.8,h));
 vec3 night=mix(vec3(.014,.026,.059),vec3(.004,.009,.022),smoothstep(.12,.7,h));
 vec3 col=mix(night,clear,day);
 vec3 lightColor=mix(vec3(1.,.47,.155),vec3(1.,.86,.66),high);
 float altitude=smoothstep(.0,.22,h);
 col=mix(horizon,col,altitude);

 // Small, direction-locked discs and forward scattering through haze.
 float halo=pow(toward,8.)*.36+pow(toward,124.)*.86;
 float disc=1.-smoothstep(.014,.017,length(d-sun));
 col+=lightColor*(halo+disc*4.6)*day*(1.-.94*cloud);
 float moonDisc=1.-smoothstep(.013,.015,length(d-moon));
 vec3 moonlight=vec3(.62,.78,1.)*(.054*pow(lunar,24.)+.12*pow(lunar,278.)+1.4*moonDisc);
 vec2 stars=d.xy*vec2(1.96,2.4)+d.z*vec2(.49,.23);
 vec2 seed=texture2D(grain,stars).rg;
 float star=smoothstep(.93,.99,seed.r)*step(.63,seed.g);
 col+=(moonlight+vec3(star*.9))*altitude*(1.-day)*(1.-cloud);

 // Sample toward the light for a bright windward edge and a cooler base.
 vec2 uv=d.xz/(h+.092)*vec2(.143,.187)+vec2(t*.00075,t*.00032);
 float n=field(uv);
 float slope=n-field(uv+mix(moon.xz,sun.xz,day)*.013);
 float density=smoothstep(.519-.231*cloud,.654-.206*cloud,n);
 float lit=clamp(.42+slope*4.2+toward*toward*.32,0.,1.);
 vec3 bright=mix(vec3(1.22,.725,.411),vec3(1.05,1.03,.99),high);
 vec3 base=mix(vec3(.355,.33,.413),vec3(.43,.53,.65),high);
 vec3 bank=mix(base,bright,lit);
 bank=mix(bank,vec3(.153,.196,.251)+.3*n+.134*lit,cloud);
 vec3 darkBank=vec3(.025,.033,.051)*(.72+.57*n)+moonlight*.2;
 bank=mix(darkBank,bank,day);
 col=mix(col,bank,mix(density,1.,cloud*.89)*smoothstep(.015,.124,h));
 col=mix(col,horizon,1.-smoothstep(0.,.045,h));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function FestivalSky({
  radius, climate,
}: {
  climate: import("./Climate").Climate;
  radius: number;
}) {
  const dome = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null);
  const light = climate.light ?? atmosphere(climate.hour, climate);
  const uniforms = useMemo(
    () => ({
      grain,
      t: { value: 0 },
      day: { value: 1 },
      high: { value: 0 },
      sun: { value: new T.Vector3() },
      moon: { value: new T.Vector3() },
      horizon: { value: new T.Color() },
      cloud: { value: 0 },
    }),
    [],
  );
  useFrame(({ camera, clock }) => {
    uniforms.t.value = clock.elapsedTime;
    uniforms.day.value = climate.day;
    uniforms.high.value = climate.high;
    uniforms.sun.value.copy(light.sun);
    uniforms.moon.value.copy(light.moon);
    uniforms.horizon.value.copy(light.horizon);
    uniforms.cloud.value = climate.cloud;
    dome.current?.position.copy(camera.position);
  });
  return (
    <mesh ref={dome} renderOrder={1000} frustumCulled={false}>
      <sphereGeometry args={[radius, 40, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        side={T.BackSide}
        vertexShader={`varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`}
        fragmentShader={sky}
      />
    </mesh>
  );
}

// Sew panels around a raised keel, including the two contrasting wing tips.
function sail(colors: readonly string[]) {
  const points: number[] = [],
    tints: number[] = [];
  const face = (a: number[], b: number[], c: number[], i: number) => {
    points.push(...a, ...b, ...c);
    const color = new T.Color(colors[i]);
    for (let j = 0; j < 3; j++) tints.push(color.r, color.g, color.b);
  };
  const nose = [0, 2.4, -1.3],
    stern = [0, -2.4, 0.85],
    keel = [0, 0.08, 0.95];
  for (const s of [-1, 1]) {
    const tip = [s * 3.1, 0.44, 0],
      inner = [s * 2.15, 0.44, 0.3],
      stripe = [s * 1.8, 0.44, 0.4];
    face(nose, tip, inner, 0);
    face(stern, tip, inner, 1);
    face(nose, inner, stripe, 2);
    face(stern, inner, stripe, 2);
    face(nose, stripe, keel, s === 1 ? 1 : 3);
    face(stern, stripe, keel, s === 1 ? 3 : 0);
    face(stern, [s * 0.72, -2.9, 1.15], [0, -2.72, 1.08], 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  g.computeVertexNormals();
  return g;
}
const silk = PALETTE.festival.kiteSilk;
const jade = PALETTE.festival.kiteJade;
export function Kite({ ghost = false }: { ghost?: boolean }) {
  const geo = useMemo(() => sail(ghost ? jade : silk), [ghost]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial
        side={T.DoubleSide}
        vertexColors
        roughness={0.78}
        metalness={0.04}
        transparent={ghost}
        opacity={ghost ? 0.5 : 1}
        depthWrite={!ghost}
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
        range = 85 + ((i * 127) % 620);
      tmp.position.set(
        Math.cos(a) * range + Math.sin(t * 0.55 + i) * 5,
        46 + (i % 9) * 13 + 4 * Math.sin(t + i),
        Math.sin(a) * range,
      );
      tmp.rotation.set(-0.28, Math.sin(i) * 0.8, Math.cos(a + t * 0.5) * 0.45);
      tmp.scale.setScalar(0.72 + (i % 5) * 0.22);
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
        args={[geo, undefined, 36]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          vertexColors
          roughness={0.76}
          metalness={0.03}
          side={T.DoubleSide}
        />
      </instancedMesh>
    </group>
  );
}
function Boulevard() {
  const flags = useMemo(() => {
    const p: number[] = [],
      colors: number[] = [];
    const shades = PALETTE.festival.pennants;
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
        tri(x, y, u, v, u, v + 0.09, z, "#3b353e");
        tri(x, y, x, y + 0.09, u, v + 0.09, z, "#3b353e");
        tri(
          x + 0.08,
          y,
          u - 0.08,
          v,
          x + 0.88,
          (y + v) / 2 - 1.65 + 0.36 * (i % 2),
          z,
          shades[(i + row + 5) % 5],
        );
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={flags}>
      <meshStandardMaterial
        roughness={0.82}
        metalness={0.02}
        side={T.DoubleSide}
        vertexColors
      />
    </mesh>
  );
}

// High-dynamic-range equirectangular reflection environment.
// Produces crisp automotive clearcoat highlights, realistic water reflections,
// and natural ground-to-sky ambient separation.
export function DuskReflections({
  night = false,
  studio = false,
  storm = false,
}: {
  night?: boolean;
  studio?: boolean;
  storm?: boolean;
}) {
  const env = useMemo(() => {
    const w = 512,
      h = 256,
      data = new Uint16Array(w * h * 4);
    const zenith = new T.Color(
      studio
        ? "#2a3038"
        : night
          ? "#0b142a"
          : storm
            ? "#556478"
            : "#2a5796",
    );
    const horizon = new T.Color(
      studio
        ? "#525a65"
        : night
          ? "#2a3b5c"
          : storm
            ? "#98a9b8"
            : "#d5d9e3",
    );
    const street = new T.Color(
      studio ? "#2c3138" : night ? "#0b0e1c" : "#2c2826",
    );
    const c = new T.Color();
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const tower = Math.floor(x / 13),
        roof = 0.065 + 0.19 * Math.abs(Math.sin(tower * 72.16));
      for (let y = 0; y < h; y++) {
        const a = (y / h - 0.5) * Math.PI;
        if (a >= 0) {
          c.copy(horizon).lerp(zenith, Math.pow(Math.min(1, a * 1.1), 1.25));
        } else {
          c.copy(street).multiplyScalar(0.68 + 0.28 * Math.cos(a));
        }
        if (!studio && a >= 0 && a < roof && tower % 4 !== 1) {
          c.copy(zenith).multiplyScalar(0.2 + 0.2 * Math.sin(32 * tower));
          if (x % 4 < 2 && y % 4 === 1 && (x + y * 7) % 13 < 5)
            c.setRGB(1.1, 0.64, 0.28);
        }
        if (studio) {
          // Broad overhead photography softbox canopy (reveals hood/roof/fender planes with crisp sheen)
          const overheadCore = Math.exp(-Math.pow((a - 1.2) / 0.24, 2));
          const overheadPattern = 0.68 + 0.32 * Math.cos(u * Math.PI * 2);
          const overheadBand = overheadCore * overheadPattern;
          c.r += overheadBand * 2.15;
          c.g += overheadBand * 2.12;
          c.b += overheadBand * 2.08;

          // Long rectangular diffused studio side light strips (traces body character line & bevels)
          const stripVertical = Math.exp(-Math.pow((a - 0.25) / 0.062, 2));
          const stripSides = Math.pow(Math.abs(Math.sin(u * Math.PI * 2)), 1.5);
          const sideStrip = stripVertical * (0.3 + 0.7 * stripSides);
          c.r += sideStrip * 1.32;
          c.g += sideStrip * 1.3;
          c.b += sideStrip * 1.28;

          // Subtle architectural clerestory bounce (gentle warm/cool gallery contrast)
          const softFill =
            Math.exp(-Math.pow((a - 0.14) / 0.16, 2)) *
            Math.exp(-Math.pow((u - 0.72) / 0.18, 2));
          c.r += softFill * 0.56;
          c.g += softFill * 0.51;
          c.b += softFill * 0.45;
        } else if (!night && !storm && a > .2) {
          // Neutral, broad sky reflection. Only the actual directional light
          // creates a solar highlight, so it moves with the visible disc.
          c.multiplyScalar(1 + .36 * Math.exp(-Math.pow((a - .36) * 5, 2)));
        }
        const i = (y * w + x) * 4;
        data[i] = T.DataUtils.toHalfFloat(c.r);
        data[i + 1] = T.DataUtils.toHalfFloat(c.g);
        data[i + 2] = T.DataUtils.toHalfFloat(c.b);
        data[i + 3] = T.DataUtils.toHalfFloat(1);
      }
    }
    const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
    tex.mapping = T.EquirectangularReflectionMapping;
    tex.magFilter = tex.minFilter = T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [night, studio, storm]);
  useEffect(() => () => env.dispose(), [env]);
  return <primitive object={env} attach="environment" />;
}
