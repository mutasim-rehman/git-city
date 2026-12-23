"use client";
import {landscape} from "./terrainCache";
import type {Grove} from "./terrain";
import {Cascade} from "./Cascade";
import {wet,groundFinish,grain,sunVector,daylight,terrainFinish} from "./Surfaces"
import {Planting,type Plant} from "./Planting"
import { useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import type { InkStreetManifest } from "./ink/Sites";
// Fracture a shared outcrop along bedding planes. The broad foot is
// embedded below grade so adjacent fragments meet the same slope.
function outcrop(detail:number){
 const g=new T.IcosahedronGeometry(.55,detail);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const scar=.89+.16*Math.sin(x*17+z*7+y*11);
   const shelf=Math.min(y,.28+x*.24-z*.21, .38-x*.26);
   pos.setXYZ(i,x*scar+y*.27,shelf*1.24,z*(1-y*.47)*scar);
 }
 g.computeVertexNormals();return g;
}
const ledge=outcrop(1),distantLedge=outcrop(0);
function Nursery({ items, kind }: { items: Plant[]; kind: keyof Grove }) {
  const ref = useRef<T.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = ref.current!,
      o = new T.Object3D(),
      c = new T.Color();
    items.forEach(([x, y, z, w, h, d, col, r = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, r, 0);
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(col));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  useFrame(({camera})=>{
    if(kind!=="stone")return;
    const mesh=ref.current!,bounds=mesh.boundingSphere;
    if(!bounds)return;
    const distance=bounds.distanceToPoint(camera.position);
    mesh.geometry=distance<180?ledge:distantLedge;
    mesh.castShadow=distance<170;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow
      receiveShadow
    >
      {kind === "wood" ? (
        <boxGeometry />
      ) : kind==="roof"?(
        <coneGeometry args={[.5,1,4]}/>
      ):(
        <primitive object={ledge} attach="geometry"/>
      )}
      <meshStandardMaterial roughness={.88} flatShading={kind!=="stone"}/>
    </instancedMesh>
  );
}
function Forest({ g }: { g: Grove }) {
  return (
    <>
      {(Object.keys(g) as (keyof Grove)[]).map((k) =>
        !g[k].length?null:k==="pine"||k==="crown"||k==="trunk"||k==="grass"?
          <Planting key={k} rows={g[k]} kind={k}/>:<Nursery key={k} items={g[k]} kind={k}/>,
      )}
    </>
  );
}
const vertex = `attribute float depthM;varying float d;varying vec3 world;uniform float t;
void main(){
  world=position;d=depthM;
  float marina=1.-smoothstep(180.,360.,length(position.xz-vec2(1660.,-840.)));
  float lake=step(10.,position.y);
  float swellAmp=mix(1.,0.35,max(marina,lake*0.65));
  world.y+=smoothstep(0.,5.,d)*swellAmp*(0.16*sin(position.x*0.075+t*1.1)+0.1*sin(position.z*0.145-t*1.45));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const fragment = `varying vec3 world;varying float d;uniform float t,dark;uniform sampler2D heights,grain;uniform vec3 sunVector;uniform float wet;uniform vec3 veil;uniform vec2 visibility;uniform float inkWater;
void main(){
  vec3 V=normalize(cameraPosition-world);
  float dist=distance(cameraPosition,world);
  vec2 q=world.xz;

  // Differentiate water bodies: Alpine Lake (y>10), Sheltered Saffron Marina, and Open Coastal Sea
  float isLake=step(10.,world.y);
  float isMarina=1.-smoothstep(180.,360.,length(q-vec2(1660.,-840.)));
  float calm=mix(1.,0.42,max(isMarina,isLake*0.5));

  // Multi-scale wind waves & capillary ripples
  float chop=(sin(q.x*0.36+sin(q.y*0.17)+t*1.42)+0.55*cos(q.y*0.54+t*1.58+sin(q.x*0.26)))*calm;
  float wave=(0.45*sin(q.x*0.078+q.y*0.14+t*0.95)+0.32*sin(q.y*0.21+sin(q.x*0.09)-t*1.15)+chop*(1.-smoothstep(90.,680.,dist))*0.42)*calm;
  float depth=max(0.,d+wave*0.38);

  // Beer-Lambert depth absorption per water body (eliminates neon cyan/turquoise!)
  vec3 lakeShallow=vec3(0.095,0.235,0.225), lakeDeep=vec3(0.018,0.068,0.115);
  vec3 marinaShallow=vec3(0.075,0.175,0.185), marinaDeep=vec3(0.022,0.064,0.102);
  vec3 seaShallow=vec3(0.072,0.185,0.205), seaDeep=vec3(0.012,0.048,0.095);

  vec3 shallowCol=mix(mix(seaShallow,marinaShallow,isMarina),lakeShallow,isLake);
  vec3 deepCol=mix(mix(seaDeep,marinaDeep,isMarina),lakeDeep,isLake);
  float absorb=1.-exp(-depth*0.14);
  vec3 base=mix(shallowCol,deepCol,clamp(absorb,0.,1.));
  base=mix(base,deepCol*0.62,smoothstep(14.,55.,depth));

  // Animated normal perturbation from dual scrolling grain octaves
  vec2 r1=texture2D(grain,q*0.032+vec2(t*0.007,t*0.003)).rg-0.5;
  vec2 r2=texture2D(grain,q*0.018+vec2(-t*0.004,t*0.006)).gr-0.5;
  vec2 ripple=r1+r2*0.8;
  float normScale=(0.042+0.075*wet)*mix(1.,0.68,isMarina);
  vec3 N=normalize(vec3(0.032*wave+ripple.x*normScale,1.,0.022*chop+ripple.y*normScale));

  // Physically based Schlick Fresnel (F0 = 0.02 for water)
  float NoV=clamp(dot(V,N),0.,1.);
  float fresnel=0.02+0.98*pow(1.-NoV,5.);

  // Atmospheric sky & terrain raymarch reflection
  vec3 ray=reflect(-V,N);
  float sunWarm=clamp(1.-sunVector.y*2.2,0.,1.);
  vec3 skyHoriz=mix(vec3(0.56,0.65,0.72),vec3(0.76,0.58,0.44),sunWarm*0.75);
  vec3 skyZenith=mix(vec3(0.11,0.21,0.36),vec3(0.18,0.24,0.36),sunWarm*0.4);
  vec3 reflected=mix(skyHoriz,skyZenith,smoothstep(0.,0.55,max(0.,ray.y)));
  reflected=mix(reflected,vec3(0.28,0.33,0.38),wet*0.72);

  for(int i=1;i<=12;i++){
    float f=float(i);
    vec3 p=world+ray*(12.+f*f*9.);
    float h=texture2D(heights,p.xz/8192.+0.5).r*1024.-128.;
    if(h>p.y+2.){
      vec3 shoreRefl=mix(vec3(0.06,0.085,0.095),vec3(0.20,0.22,0.26),smoothstep(40.,420.,h));
      reflected=mix(reflected,shoreRefl,0.82);
      break;
    }
  }

  vec3 col=mix(base,reflected,clamp(0.12+fresnel*0.78,0.,0.9));
  col+=vec3(0.015,0.024,0.028)*wave;

  // Crisp solar sparkle + subtle grazing sun sheen
  float sunDot=max(0.,dot(ray,normalize(sunVector)));
  float glint=pow(sunDot,190.);
  float sheen=pow(sunDot,22.)*0.11;
  vec3 sunTint=mix(vec3(1.0,0.92,0.80),vec3(1.0,0.64,0.34),sunWarm);
  float horiz=1.0-smoothstep(0.08,0.42,abs(N.x)+abs(N.z));
  float inkGlint=mix(glint, pow(sunDot,48.)*horiz*0.55, inkWater);
  float inkSheen=mix(sheen, sheen*0.35*horiz, inkWater);
  col+=sunTint*(inkGlint*(0.65+0.4*smoothstep(0.15,0.7,wave))+inkSheen)*(1.-wet*0.75);
  if(inkWater>0.5){
    col=mix(col, mix(col, vec3(0.18,0.32,0.38), 0.22), wet*0.45);
  }

  // Subtle broken shoreline foam (no solid neon white-green bands!)
  float foamNoise=texture2D(grain,q*0.09+vec2(t*0.012,-t*0.008)).r;
  float shoreEdge=(1.-smoothstep(0.04,1.15,depth+0.8*ripple.x))*smoothstep(0.28,0.72,foamNoise);
  float surfLace=(1.-smoothstep(0.06,0.34,abs(depth-1.75+0.42*sin(q.y*0.24+t*1.1))))*smoothstep(0.35,0.78,foamNoise)*0.38*(1.-isMarina*0.75);
  col=mix(col,vec3(0.82,0.86,0.88),clamp(shoreEdge*0.58+surfLace,0.,0.68));

  // Nighttime darkening with cool moonlight sheen
  col=mix(col,col*vec3(0.12,0.18,0.29)+vec3(0.06,0.10,0.18)*glint,dark);

  // Aerial perspective fog blend
  col=mix(col,veil,smoothstep(visibility.x,visibility.y,1./gl_FragCoord.w));
  float alpha=min(1.,mix(0.68,1.,smoothstep(0.,4.2,depth))+0.28*shoreEdge);
  gl_FragColor=vec4(col,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function atlas(
  plots: {
    x: number;
    z: number;
    height: number;
    width: number;
    depth: number;
  }[],
) {
  const a=landscape().heights.slice();
  for (const b of plots)
    for (let i = -b.width / 2; i < b.width / 2; i += 12)
      for (let j = -b.depth / 2; j < b.depth / 2; j += 12)
        a[
          Math.round((b.z + j) / 16 + 256) * 512 +
            Math.round((b.x + i) / 16 + 256)
        ] = (128 + b.height) / 4;
  const t = new T.DataTexture(a, 512, 512, T.RedFormat);
  t.needsUpdate = true;
  return t;
}
function filterGroveForInkQuay(g: Grove, q: { minX: number; maxX: number; minZ: number; maxZ: number }): Grove {
  const minX = q.minX - 6;
  const maxX = q.maxX + 8;
  const minZ = q.minZ - 6;
  const maxZ = q.maxZ + 6;
  const keep = (item: Plant) => {
    const x = item[0];
    const z = item[2];
    return !(x >= minX && x <= maxX && z >= minZ && z <= maxZ);
  };
  return {
    trunk: g.trunk.filter(keep),
    grass: g.grass.filter(keep),
    pine: g.pine.filter(keep),
    crown: g.crown.filter(keep),
    stone: g.stone.filter(keep),
    wood: g.wood,
    roof: g.roof,
  };
}

export function Calder({
  space,
  plots,
  inkManifest = null,
}: {
  night: boolean;
  space: import("@/game/airspace").Space;
  plots: Parameters<typeof atlas>[0];
  inkManifest?: InkStreetManifest | null;
}) {
  const {tiles,route}=landscape();
  const filteredGroves = useMemo(() => {
    if (inkManifest?.scope !== "gate-d") return null;
    const q = inkManifest.quay.bounds;
    return {
      tiles: tiles.map((t) => filterGroveForInkQuay(t.g, q)),
      route: filterGroveForInkQuay(route.g, q),
    };
  }, [tiles, route, inkManifest]);
  useLayoutEffect(()=>{
    const release=route.barriers.map(b=>space.physical.add(b));
    for(const items of [route.g,...tiles.map(t=>t.g)]){
      for(const [x,y,z,w,h,d] of items.wood){
        if(w<14||h<8||d<10)continue;
        release.push(space.add(x,z,w/2,d/2,y+h/2,"building"));
      }
    }
    return ()=>release.forEach(fn=>fn());
  },[space,route,tiles]);
  const water = useMemo(
    () =>
      new T.ShaderMaterial({
        uniforms: {
          heights: { value: atlas(plots) },grain,wet,sunVector,
          veil: { value: new T.Color() },
          visibility: { value: new T.Vector2(4250,10000) },
          t: { value: 0 },
          dark: { value: 0 },
          inkWater: { value: inkManifest ? 1 : 0 },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
      }),
    [plots, inkManifest],
  );
  useEffect(
    () => () => {
      water.uniforms.heights.value.dispose();
      water.dispose();
    },
    [water],
  );
  useFrame(({ clock, scene }) => {
    if (scene.fog instanceof T.Fog) {
      water.uniforms.veil.value.copy(scene.fog.color);
      water.uniforms.visibility.value.set(scene.fog.near, scene.fog.far);
    }
    Object.assign(water.uniforms.t,{value:clock.elapsedTime});
    Object.assign(water.uniforms.dark,{value:1-daylight.value*(1-wet.value*.46)});
  });
  return (
    <>
      {tiles.map(({ soil, sea, g }, i) => (
        <group key={i}>
          <mesh geometry={soil} receiveShadow>
            <meshStandardMaterial vertexColors roughness={1} onBeforeCompile={terrainFinish} />
          </mesh>
          {sea && <mesh geometry={sea} material={water} />}
          <Forest g={filteredGroves ? filteredGroves.tiles[i] : g} />
        </group>
      ))}
      <Cascade/>
      <mesh geometry={route.geo} receiveShadow>
        <meshStandardMaterial side={T.DoubleSide} vertexColors onBeforeCompile={groundFinish} />
      </mesh>
      <Forest g={filteredGroves ? filteredGroves.route : route.g} />
    </>
  );
}
