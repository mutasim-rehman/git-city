"use client";
import {landscape} from "./terrainCache";
import { terrainSolids, type Grove } from "./terrain";
import {Cascade} from "./Cascade";
import {rotorWash,wet,groundFinish,grain,sunVector,daylight,terrainFinish,rainfall,windStrength} from "./Surfaces"
import {applyStylizedShader,stylizedUniforms} from "@/lib/city/stylizedShader"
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
      <meshStandardMaterial
        roughness={.88}
        flatShading={kind!=="stone"}
        customProgramCacheKey={() => "canvas-nursery-" + kind}
        onBeforeCompile={(shader) => {
          if (kind === "stone") {
            shader.vertexShader =
              "varying vec3 vRockNorm; varying vec3 vRockWorld;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                `#include <begin_vertex>
                vRockNorm = normalize(normal);
                #ifdef USE_INSTANCING
                  vRockWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
                #else
                  vRockWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
                #endif`,
              );
            shader.fragmentShader =
              "varying vec3 vRockNorm; varying vec3 vRockWorld;\n" +
              shader.fragmentShader.replace(
                "#include <color_fragment>",
                `#include <color_fragment>
                // Ghibli / Zelda painterly moss caps on upward-facing rock ledges
                float mossNoise = sin(vRockWorld.x * 0.45) * cos(vRockWorld.z * 0.42) * 0.14;
                float moss = smoothstep(0.46, 0.78, vRockNorm.y + mossNoise) * (1.0 - smoothstep(260.0, 410.0, vRockWorld.y));
                vec3 mossCol = mix(vec3(0.24, 0.44, 0.28), vec3(0.48, 0.65, 0.34), smoothstep(0.55, 0.92, vRockNorm.y));
                diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, moss * 0.76);`,
              );
          }
          applyStylizedShader(shader, {
            rampStrength: 0.82,
            shadowTintStrength: 0.62,
            rimStrength: 0.24,
            brushStrength: 0.16,
            brushScale: 0.14,
          });
        }}
      />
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
const fragment = `varying vec3 world;varying float d;uniform float t,dark;uniform sampler2D heights,grain;uniform vec3 sunVector;uniform float wet,rainfall,windStrength,uSunsetFactor,uRainMood;uniform vec3 rotorWash,uShadowTint,uRimColor,uHazeMid;uniform vec3 veil;uniform vec2 visibility;
void main(){
  vec3 V=normalize(cameraPosition-world);
  float dist=distance(cameraPosition,world);
  vec2 q=world.xz;

  float isLake=step(10.,world.y);
  float isMarina=1.-smoothstep(180.,360.,length(q-vec2(1660.,-840.)));
  float calm=mix(1.,0.42,max(isMarina,isLake*0.5));

  // Painterly Ghibli / Zelda broad wave swells (clean shapes, no high-freq noisy grit)
  float chop=(sin(q.x*0.24+sin(q.y*0.14)+t*1.15)+0.52*cos(q.y*0.36+t*1.28+sin(q.x*0.19)))*calm;
  float wave=(0.48*sin(q.x*0.062+q.y*0.11+t*0.82)+0.34*sin(q.y*0.16+sin(q.x*0.07)-t*0.95)+chop*(1.-smoothstep(110.,720.,dist))*0.34)*calm;
  float depth=max(0.,d+wave*0.34);

  // Stylized banded depth ramp (Ghibli mineral jade/cerulean -> Arcane slate-indigo)
  vec3 lakeShallow=vec3(0.20,0.52,0.52), lakeDeep=vec3(0.06,0.22,0.34);
  vec3 marinaShallow=vec3(0.16,0.44,0.49), marinaDeep=vec3(0.055,0.19,0.31);
  vec3 seaShallow=vec3(0.15,0.42,0.50), seaDeep=vec3(0.045,0.16,0.29);

  vec3 shallowCol=mix(mix(seaShallow,marinaShallow,isMarina),lakeShallow,isLake);
  vec3 deepCol=mix(mix(seaDeep,marinaDeep,isMarina),lakeDeep,isLake);
  float depthGrad=clamp(1.-exp(-depth*0.15),0.,1.);
  // Soft painterly depth bands
  float bandedDepth=0.35*smoothstep(0.08,0.28,depthGrad)+0.35*smoothstep(0.36,0.62,depthGrad)+0.30*smoothstep(0.68,0.92,depthGrad);
  vec3 base=mix(shallowCol,deepCol,mix(depthGrad,bandedDepth,0.55));
  base=mix(base,uShadowTint*0.58,uRainMood*0.42);

  // Stylized scrolling brushstroke ripples
  vec2 r1=texture2D(grain,q*0.022+vec2(t*0.0055,t*0.0025)).rg-0.5;
  vec2 r2=texture2D(grain,q*0.013+vec2(-t*0.0032,t*0.0048)).gr-0.5;
  vec2 ripple=r1+r2*0.75;
  if (rainfall>.01 && dist<175.) {
    vec2 cell=q*1.6;
    float phase=fract(t*1.75+texture2D(grain,(floor(cell)+.5)*.0125).b*9.);
    vec2 dir=fract(cell)-.5;
    float radius=length(dir);
    float wavefront=1.-smoothstep(.014,.058,abs(radius-.44*phase));
    ripple+=dir*wavefront*(1.-phase)*rainfall*2.6*(1.-smoothstep(40.,175.,dist));
  }
  if(rotorWash.z>.01){
    vec2 offset=world.xz-rotorWash.xy;
    float radius=length(offset);
    ripple+=offset/max(.2,radius)*sin(radius*3.1-t*13.)*(1.-smoothstep(4.,19.,radius))*rotorWash.z*2.6;
  }
  float normScale=(0.036+0.042*rainfall+0.022*windStrength)*mix(1.,0.65,isMarina);
  vec3 N=normalize(vec3(0.028*wave+ripple.x*normScale,1.,0.020*chop+ripple.y*normScale));

  float NoV=clamp(dot(V,N),0.,1.);
  float fresnel=0.05+0.92*pow(1.-NoV,4.2);

  // Simplified stylized sky & shoreline silhouette reflection
  vec3 ray=reflect(-V,N);
  vec3 skyHoriz=mix(veil,uRimColor*0.85,uSunsetFactor*0.55);
  vec3 skyZenith=mix(vec3(0.24,0.48,0.68),vec3(0.27,0.36,0.52),uSunsetFactor);
  skyZenith=mix(skyZenith,vec3(0.11,0.19,0.31),dark);
  vec3 reflected=mix(skyHoriz,skyZenith,smoothstep(0.,0.52,max(0.,ray.y)));
  reflected=mix(reflected,uHazeMid,0.28+uRainMood*0.35);

  for(int i=1;i<=10;i++){
    float f=float(i);
    vec3 p=world+ray*(14.+f*f*10.);
    float h=texture2D(heights,p.xz/8192.+0.5).r*1024.-128.;
    if(h>p.y+2.){
      vec3 shoreRefl=mix(uShadowTint*0.48,vec3(0.24,0.35,0.42),smoothstep(40.,400.,h));
      reflected=mix(reflected,shoreRefl,0.78);
      break;
    }
  }

  vec3 col=mix(base,reflected,clamp(0.16+fresnel*0.72,0.,0.86));

  // Crisp illustrated water-crest highlights & sunset/sunlit sparkle ribbons (Zelda / Ghibli style)
  float sunDot=max(0.,dot(ray,normalize(sunVector)));
  float crispSparkle=smoothstep(0.968,0.992,sunDot)*(0.75+0.45*smoothstep(0.1,0.55,wave));
  float sheen=smoothstep(0.76,0.96,sunDot)*0.22;
  vec3 sunTint=mix(vec3(0.98,0.92,0.78),vec3(0.98,0.72,0.47),uSunsetFactor);
  col+=sunTint*(crispSparkle*0.95+sheen)*(1.-windStrength*0.82)*(1.-dark*0.72);

  // Subtle painted surface contour lines (horizontal Ghibli shimmer streaks)
  float shimmer=smoothstep(0.62,0.78,texture2D(grain,vec2(q.x*0.035+t*0.008,q.y*0.14)).a)*smoothstep(0.15,0.65,wave+0.35);
  col+=mix(vec3(0.06,0.11,0.12),sunTint*0.14,0.45)*shimmer*(1.-dark*0.55)*(1.-smoothstep(65.,320.,dist));

  // Crisp illustrated shoreline foam ribbons hugging banks & docks
  float foamNoise=texture2D(grain,q*0.075+vec2(t*0.01,-t*0.007)).a;
  float shoreEdge=(1.-smoothstep(0.05,1.25,depth+0.72*ripple.x))*smoothstep(0.26,0.58,foamNoise);
  float surfRibbon=(1.-smoothstep(0.06,0.30,abs(depth-1.85+0.45*sin(q.y*0.22+t*1.05))))*smoothstep(0.32,0.64,foamNoise)*0.48*(1.-isMarina*0.65);
  vec3 foamCol=mix(vec3(0.95,0.94,0.88),vec3(0.75,0.84,0.86),uRainMood);
  col=mix(col,foamCol,clamp(shoreEdge*0.72+surfRibbon,0.,0.82));

  // Readable luminous night water with warm amber village reflections near marina
  float harborWarm=isMarina*smoothstep(0.,240.,dist)*(1.-smoothstep(240.,480.,dist));
  col=mix(col,col*vec3(0.22,0.34,0.48)+vec3(0.14,0.22,0.32)*fresnel+vec3(0.34,0.22,0.09)*harborWarm*shimmer,dark);

  // Layered atmospheric horizon blend
  col=mix(col,veil,smoothstep(visibility.x,visibility.y,1./gl_FragCoord.w));
  float alpha=min(1.,mix(0.74,1.,smoothstep(0.,3.8,depth))+0.26*shoreEdge);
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
    const bodies=[...route.barriers,...terrainSolids(route.g)];
    for(const tile of tiles)bodies.push(...terrainSolids(tile.g));
    return space.physical.addStatic(bodies);
  },[space,route,tiles]);
  const water = useMemo(
    () =>
      new T.ShaderMaterial({
        uniforms: {
          heights: { value: atlas(plots) },rotorWash,grain,wet,sunVector,rainfall,windStrength,
          uSunsetFactor: stylizedUniforms.uSunsetFactor,
          uRainMood: stylizedUniforms.uRainMood,
          uShadowTint: stylizedUniforms.uShadowTint,
          uRimColor: stylizedUniforms.uRimColor,
          uHazeMid: stylizedUniforms.uHazeMid,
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
