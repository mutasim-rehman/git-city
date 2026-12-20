"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { LayoutRect } from "@/lib/city/layout";
import { PALETTE } from "@/lib/city/palette";

const sky = `
varying vec3 ray;
uniform float t,weather,day,high,cloud,hour;
float rand(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 return .52*noise(p)+.27*noise(p*2.15+vec2(1.7,3.1))+.14*noise(p*4.7+vec2(5.2,1.3))+.07*noise(p*10.4);
}
void main(){
 vec3 d=normalize(ray);
 float h=max(d.y,0.);
 vec3 sun=normalize(vec3(570.*sin((hour-12.)*.261799),245.+445.*high,-280.));
 float sunAmt=max(dot(d,sun),0.);

 // Sophisticated Rayleigh + Mie twilight/golden-hour sky (Firewatch / Forza Horizon clarity)
 vec3 goldenHorizon=vec3(.88,.64,.47);
 vec3 goldenMid=vec3(.34,.48,.67);
 vec3 goldenZenith=vec3(.09,.19,.36);
 vec3 col=mix(goldenHorizon,goldenMid,smoothstep(.0,.26,h));
 col=mix(col,goldenZenith,smoothstep(.18,.82,h));

 // Subtle cool morning shift before noon
 vec3 morn=mix(vec3(.84,.72,.61),vec3(.24,.46,.71),smoothstep(.0,.34,h));
 morn=mix(morn,vec3(.08,.21,.44),smoothstep(.24,.84,h));
 col=mix(col,morn,1.-smoothstep(9.5,14.5,hour));

 // Crisp alpine midday sky
 vec3 noon=mix(vec3(.68,.79,.88),vec3(.22,.45,.72),smoothstep(.0,.34,h));
 noon=mix(noon,vec3(.07,.20,.46),smoothstep(.24,.85,h));
 col=mix(col,noon,high);

 // Atmospheric Mie sun glow & clean solar disc
 float r=length(d-sun);
 col+=mix(vec3(.95,.56,.26),vec3(.95,.85,.68),high)*pow(sunAmt,7.)*.42;
 col+=vec3(1.,.91,.72)*smoothstep(.045,.022,r)*1.4;

 // Multi-layer volumetric-feeling clouds with lit tops and cool undersides
 vec2 uv=d.xz/(h+.075)*vec2(1.45,1.95)+vec2(t*.007,t*.002);
 float n=fbm(uv);
 float nSun=fbm(uv+sun.xz*.075);
 float density=smoothstep(.52-cloud*.22,.74-cloud*.18,n)*smoothstep(.02,.18,h);
 float lightLit=clamp(.45+(n-nSun)*2.6+pow(sunAmt,3.)*.45,0.,1.);
 vec3 cloudDark=mix(vec3(.42,.39,.48),vec3(.46,.54,.63),high);
 vec3 cloudBright=mix(vec3(.96,.80,.66),vec3(.96,.95,.93),high);
 vec3 cloudCol=mix(cloudDark,cloudBright,lightLit);
 col=mix(col,cloudCol,density*(.62+.25*cloud));

 // Overcast veil
 vec3 stormSky=mix(vec3(.50,.55,.61),vec3(.20,.26,.34),smoothstep(.03,.68,h))+.14*n;
 col=mix(col,stormSky,cloud*.78);

 // Deep clear night sky with faint zenith-horizon atmospheric gradient
 vec3 nightSky=mix(vec3(.055,.082,.15),vec3(.009,.016,.038),smoothstep(.0,.58,h))+.012*n;
 col=mix(nightSky,col,day);

 // Horizon aerial blend below horizon line
 float below=smoothstep(.0,-.12,d.y);
 vec3 groundBounce=mix(vec3(.03,.04,.07),mix(vec3(.44,.38,.34),vec3(.52,.60,.66),high),day);
 col=mix(col,groundBounce,below);

 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function FestivalSky({
  radius,
  weather = 0,
  climate,
}: {
  climate: import("./Climate").Climate;
  radius: number;
  weather?: number;
}) {
  const dome = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null);
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      day: { value: 1 },
      high: { value: 0 },
      hour: { value: 17 },
      cloud: { value: 0 },
      weather: { value: 0 },
    }),
    [],
  );
  useFrame(({ camera, clock }) => {
    uniforms.day.value = climate.day;
    uniforms.high.value = climate.high;
    uniforms.hour.value = climate.hour;
    uniforms.weather.value = weather;
    uniforms.cloud.value = climate.cloud;
    dome.current?.position.copy(camera.position);
    if (dome.current) dome.current.material.uniforms.t.value = clock.elapsedTime;
  });
  return (
    <mesh ref={dome} renderOrder={-1000} frustumCulled={false}>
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
            : "#e4c2a3",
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
        } else if (!night && !storm) {
          // Controlled solar reflection lobe + warm golden horizon band
          const sunDist = Math.hypot((u - 0.75) * 3.2, a - 0.44);
          const sunCore = Math.exp(-sunDist * sunDist * 110) * 3.6;
          const sunHalo = Math.exp(-sunDist * 4.2) * 0.75;
          c.r += sunCore * 1.0 + sunHalo * 0.95;
          c.g += sunCore * 0.88 + sunHalo * 0.68;
          c.b += sunCore * 0.68 + sunHalo * 0.42;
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
