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
 col=mix(col,mix(vec3(1.,.69,.51),vec3(.12,.46,.77),smoothstep(.0,.38,h)),1.-smoothstep(10.,15.,hour));
 vec3 sun=normalize(vec3(570.*sin((hour-12.)*.261799),245.+445.*high,-280.));
 float r=length(d-sun);
 col+=vec3(1.,.43,.12)*exp(-r*6.)+vec3(1.,.92,.56)*(1.-smoothstep(.065,.067,r));
 vec2 uv=d.xz/(h+.055)*vec2(1.65,2.3)+vec2(t*.012,0.);
 float n=.54*noise(uv)+.29*noise(uv*2.3)+.12*noise(uv*5.5)+.05*noise(uv*13.);
 float mask=smoothstep(.535-cloud*.24,.66-cloud*.19,n)*smoothstep(.015,.14,h);
 col=mix(col,mix(vec3(1.,.76,.53),vec3(.66,.53,.69),smoothstep(.54,.75,n)),mask*.68);
 vec3 noon=mix(vec3(.68,.86,1.04),vec3(.026,.21,.56),smoothstep(.0,.67,h));
 noon=mix(noon,mix(vec3(.8,.92,1.),vec3(1.62,1.49,1.25),smoothstep(.48,.69,n)),mask*.88);
 col=mix(col,noon,high);
 col+=vec3(1.,.78,.52)*(exp(-r*5.)*.68+4.*(1.-smoothstep(.042,.045,r)));
 col=mix(col,mix(vec3(.43,.51,.61),vec3(.12,.19,.31),smoothstep(.04,.65,h))+.24*n+.31*mask,cloud);
 col=mix(mix(vec3(.039,.057,.125),vec3(.003,.006,.024),smoothstep(.0,.55,h))+.013*n,col,day);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`;
export function FestivalSky({ radius,weather=0,climate }: {climate:import("./Climate").Climate; radius: number;weather?:number }) {
  const dome = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null);
  const uniforms = useMemo(() => ({ t: { value: 0 },day:{value:1},high:{value:0},hour:{value:17},cloud:{value:0},weather:{value:0} }), []);
  useFrame(({ camera, clock }) => {
    uniforms.day.value=climate.day;uniforms.high.value=climate.high;uniforms.hour.value=climate.hour;uniforms.weather.value=weather;uniforms.cloud.value=climate.cloud;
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
        vertexShader={`varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`}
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
// The fixed horizon holds dark building silhouettes and bright strip sources.
// Three prefilters the linear radiance texture once per lighting regime.
export function DuskReflections({night=false,studio=false,storm=false}:{night?:boolean;studio?:boolean;storm?:boolean}) {
  const env=useMemo(()=>{
    const w=512,h=256,data=new Uint16Array(w*h*4);
    const zenith=new T.Color(studio?"#192338":night?"#162652":storm?"#78879e":"#5596de");
    const horizon=new T.Color(studio?"#536176":night?"#687aab":storm?"#cee0ea":"#ffe5cb");
    const street=new T.Color(studio?"#162033":night?"#13152b":"#504541");
    const c=new T.Color();
    for(let x=0;x<w;x++){
      const tower=Math.floor(x/13),roof=.075+.21*Math.abs(Math.sin(tower*72.16));
      for(let y=0;y<h;y++){
        const a=(y/h-.5)*Math.PI;
        c.copy(horizon).lerp(zenith,Math.min(1,a*1.28)**2);
        if(a<0)c.copy(street).multiplyScalar(.55+.35*Math.cos(a));
        if(!studio&&a>=0&&a<roof&&tower%4!==1){
          c.copy(zenith).multiplyScalar(.25+.25*Math.sin(32*tower));
          if(x%4<2&&y%4===1&&(x+y*7)%13<5)c.setRGB(1.35,.71,.31);
        }
        if(studio){
          if((Math.abs(a-.46)<.068&&x%128<86)||(x%113<6&&a>-.11&&a<.86))c.setRGB(4.8,5.4,6.1);
          if(Math.abs(a-.9)<.16&&x%180<80)c.setRGB(5.6,4.88,3.75);
        }else if(!night&&!storm&&Math.abs(x-386)<9&&Math.abs(a-.52)<.047)c.setRGB(4,3.65,3);
        const i=(y*w+x)*4;
        data[i]=T.DataUtils.toHalfFloat(c.r);
        data[i+1]=T.DataUtils.toHalfFloat(c.g);
        data[i+2]=T.DataUtils.toHalfFloat(c.b);
        data[i+3]=T.DataUtils.toHalfFloat(1);
      }
    }
    const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
    tex.mapping=T.EquirectangularReflectionMapping;
    tex.magFilter=tex.minFilter=T.LinearFilter;
    tex.needsUpdate=true;
    return tex;
  },[night,studio,storm]);
  useEffect(()=>()=>env.dispose(),[env]);
  return <primitive object={env} attach="environment"/>;
}
