import {useLayoutEffect,useMemo,useRef,useEffect} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import {masonry} from "./Surfaces";
import {venues,type Block} from "./blocks";
export function lettering() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  venues.forEach(([name, type, base, accent], i) => {
    const x = (i % 4) * 512,
      y = Math.floor(i / 4) * 288;
    ctx.fillStyle = base;
    ctx.fillRect(x, y, 512, 288);
    ctx.lineWidth = 5;
    ctx.strokeStyle = accent;
    ctx.strokeRect(x + 8, y + 8, 496, 124);
    ctx.strokeRect(x + 8, y + 152, 496, 126);
    ctx.fillStyle = "#ffedc6";
    ctx.font = i % 3 ? "900 81px Arial" : "italic bold 82px Georgia";
    ctx.fillText(name, x + 256, y + 99, 464);
    ctx.fillStyle = accent;
    ctx.font = "900 78px Arial";
    ctx.fillText(type, x + 256, y + 242, 470);
  });
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Screen-door fade leaves the permanent frontage visible through the transition.
const fade:T.MeshStandardMaterial["onBeforeCompile"]=shader=>{
  shader.vertexShader=shader.vertexShader.replace("#include <project_vertex>",`#include <project_vertex>
    #ifdef USE_INSTANCING
      vec3 center=(modelViewMatrix*instanceMatrix[3]).xyz;
      if(dot(center,center)>205.*205.)gl_Position=vec4(2.,2.,2.,1.);
    #endif
  `);
  shader.fragmentShader=shader.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
    if(gl_FragCoord.w<1./132.){
    float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(smoothstep(132.,186.,gl_FragCoord.z/gl_FragCoord.w)>threshold)discard;
    }
  `);
};
function Parts({batch}:{batch:Block["batches"][number]}){
  const {kind,matrix,color}=batch;
  const mesh=useRef<T.InstancedMesh>(null);
  useLayoutEffect(()=>{
    const m=mesh.current!;
    m.instanceMatrix=new T.InstancedBufferAttribute(matrix,16);
    m.instanceColor=new T.InstancedBufferAttribute(color,3);
    m.computeBoundingSphere();
  },[matrix,color]);
  const flat = kind === "shade" || kind === "pool";
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, color.length/3]}
      castShadow={kind==="stone"||kind==="canopy"}
      receiveShadow={kind==="stone"}
    >
      {flat ? (
        <planeGeometry />
      ) : kind === "ball" ? (
        <icosahedronGeometry args={[0.5, 0]} />
      ) : kind === "pole" || kind === "canopy" ? (
        <cylinderGeometry args={[kind === "pole" ? 0.5 : 0.065, 0.5, 1, 7]} />
      ) : (
        <boxGeometry />
      )}
      {flat ? (
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`varying vec2 p;varying vec3 tone;void main(){p=uv*2.-1.;tone=vec3(0.);
 #ifdef USE_INSTANCING_COLOR
 tone=instanceColor;
 #endif
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 p;varying vec3 tone;void main(){gl_FragColor=vec4(tone,(1.-smoothstep(.22,1.,length(p)))*${kind === "pool" ? 0.38 : 0.56});
 #include <colorspace_fragment>
 }`}
        />
      ) : kind === "glass" ? (
        <meshStandardMaterial onBeforeCompile={fade} transparent depthWrite={false} opacity={.21}
          roughness={.09} metalness={.65} envMapIntensity={1.85} />
      ) : kind === "bulb" ? (
        <meshBasicMaterial onBeforeCompile={fade} color={new T.Color(1.78,1.49,1.23)} toneMapped={false} />
      ) : (
        <meshStandardMaterial onBeforeCompile={(s,r)=>{fade(s,r);masonry(s)}} roughness={0.8} />
      )}
    </instancedMesh>
  );
}

export function HighStreet({block,atlas}:{block:Block;atlas:T.Texture}){
  const group=useRef<T.Group>(null);
  const [x,z]=useMemo(()=>block.key.split(",").map(v=>Number(v)*144+72),[block.key]);
  useFrame(({camera})=>{
    const dx=Math.max(0,Math.abs(camera.position.x-x)-112);
    const dz=Math.max(0,Math.abs(camera.position.z-z)-112);
    group.current!.visible=dx*dx+dz*dz<195*195;
  });
  const signs=useMemo(()=>{
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.BufferAttribute(block.position,3));
    g.setAttribute("uv",new T.BufferAttribute(block.uv,2));
    g.setIndex(new T.BufferAttribute(block.index,1));
    return g;
  },[block]);
  useEffect(()=>()=>signs.dispose(),[signs]);
  return <group ref={group}>{block.batches.map(batch=><Parts key={batch.kind} batch={batch}/>)}
    <mesh geometry={signs}><meshBasicMaterial onBeforeCompile={fade} color={new T.Color().setScalar(block.night?1.95:.88)} map={atlas} toneMapped={false}/></mesh></group>;
}
