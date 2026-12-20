"use client";
import {landscape} from "./terrainCache";
import type {Grove} from "./terrain";
import {Cascade} from "./Cascade";
import {wet,groundFinish,grain,sunVector,daylight,terrainFinish} from "./Surfaces"
import {Planting,type Plant} from "./Planting"
import { useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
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
void main(){world=position;d=depthM;world.y+=smoothstep(.0,5.,d)*(.21*sin(position.x*.08+t)+.12*sin(position.z*.17-t*1.6));gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`;
const fragment = `varying vec3 world;varying float d;uniform float t,dark;uniform sampler2D heights,grain; uniform vec3 sunVector; uniform float wet;uniform vec3 veil;uniform vec2 visibility;
void main(){
 vec3 V=normalize(cameraPosition-world);float dist=distance(cameraPosition,world);
 vec2 q=world.xz;
 float chop=sin(q.x*.39+sin(q.y*.18)+t*1.55)+.55*cos(q.y*.61+t*1.72+sin(q.x*.29));
 float wave=.45*sin(q.x*.082+q.y*.155+t)+.31*sin(q.y*.23+sin(q.x*.1)-t)+chop*(1.-smoothstep(80.,600.,dist))*.43;
 float depth=d+wave*.57;
 vec3 base=mix(vec3(.39,.83,.62),vec3(.025,.42,.46),smoothstep(0.,9.,depth));
 base=mix(base,world.y>0.?vec3(.016,.22,.33):vec3(.009,.115,.255),smoothstep(8.,58.,depth));
 // March the reflected ray against a coarse elevation and rooftop atlas.
 vec2 ripple=texture2D(grain,q*.037+vec2(t*.008,.0)).rg-.5;
 ripple+=texture2D(grain,q*.021+vec2(.0,t*.005)).gr-.5;
 vec3 N=normalize(vec3(.036*wave,1.,.017*chop)+vec3(ripple.x,0.,ripple.y)*(.037+.095*wet));
 float fresnel=pow(1.-clamp(dot(V,N),0.,1.),4.);
 vec3 ray=reflect(-V,N);
 vec3 reflected=mix(vec3(.43,.64,.81),vec3(.095,.28,.5),smoothstep(0.,.62,ray.y));
 reflected=mix(reflected,vec3(.39,.46,.52),wet*.76);
 for(int i=1;i<=12;i++){
 float f=float(i);vec3 p=world+ray*(12.+f*f*9.);
 float h=texture2D(heights,p.xz/8192.+.5).r*1024.-128.;
 if(h>p.y+2.){reflected=mix(vec3(.028,.108,.125),vec3(.29,.34,.44),smoothstep(50.,440.,h));break;}
 }
 vec3 col=mix(base,reflected,.14+fresnel*.69)+wave*.017;
 float glint=pow(max(0.,dot(ray,sunVector)),160.);
 col+=vec3(1.,.61,.24)*glint*(.42+smoothstep(.27,.8,wave));
 float edge=1.-smoothstep(.06,1.24,depth+1.3*ripple.x);
 col+=vec3(.73,.91,1.)*wet*.16*abs(ripple.x);
 float lace=1.-smoothstep(.08,.39,abs(depth-2.1+.55*sin(q.y*.3+t)));
 col=mix(col,vec3(.9,1.,.94),clamp(edge+.69*lace,0.,1.));
 col=mix(col,col*vec3(.1,.17,.32)+vec3(.09,.17,.31)*glint,dark);
 col=mix(col,veil,smoothstep(visibility.x,visibility.y,1./gl_FragCoord.w));
 gl_FragColor=vec4(col,min(1.,mix(.52,1.,smoothstep(.0,6.,d))+.45*edge));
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
export function Calder({
  space,
  plots,
}: {
  night: boolean;
  space: import("@/game/airspace").Space;
  plots: Parameters<typeof atlas>[0];
}) {
  const {tiles,route}=landscape();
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
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
      }),
    [plots],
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
          <Forest g={g} />
        </group>
      ))}
      <Cascade/>
      <mesh geometry={route.geo} receiveShadow>
        <meshStandardMaterial side={T.DoubleSide} vertexColors onBeforeCompile={groundFinish} />
      </mesh>
      <Forest g={route.g} />
    </>
  );
}
