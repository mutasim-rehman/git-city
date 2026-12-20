import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { hash } from "@/lib/city/relief";
import { daylight, grain, seconds, wet } from "./Surfaces";

// World-space ribbons. The lip is shared by a meandering feeder, a broad
// chute and two narrower curtains. Free fall accelerates quadratically.
function stream() {
  const vertices: number[] = [],
    uv: number[] = [],
    tri: number[] = [];
  function ribbon(
    nx: number,
    ny: number,
    at: (u: number, v: number) => number[],
  ) {
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const k = vertices.length / 3,
          u = i / nx,
          v = j / ny;
        const [x, y, z, t] = at(u, v);
        vertices.push(x, y, z);
        uv.push(u, t);
        if (i && j) tri.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
      }
  }
  ribbon(20, 60, (u, v) => {
    const z = -2720 + 222 * v;
    return [
      13 * Math.sin((z + 2496) * 0.032) +
        (u - 0.5) * (31 + 8 * Math.sin(v * 13)),
      145 + (1 - v) * 8 + 0.34 * Math.sin(u * 31 + v * 58),
      z + 2498,
      -2 + 2 * v,
    ];
  });
  for (const [offset, width, reach, lip] of [
    [-8, 23, 36, 0],
    [11, 10, 26, -2],
    [-19, 5, 29, -4],
    [2, 9, 41, -1],
  ]) {
    ribbon(21, 39, (u, v) => {
      const fringe = 1 + v * 0.35 + 0.048 * Math.cos(v * 23 + offset);
      return [
        offset +
          (u - 0.5) * width * fringe +
          1.6 * Math.sin(v * 6 + offset) * v,
        145 + lip - 91 * v * v,
        reach * v +
          Math.sin(u * 13 + offset) * 1.1 +
          Math.sin(v * 13 + offset) * 0.7,
        v,
      ];
    });
  }
  ribbon(32, 30, (u, v) => [
    (u - 0.5) * (62 + 84 * v),
    58.45 + 0.36 * Math.sin(36 * v + u * 21),
    20 + 124 * v,
    1.01 + v,
  ]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(tri);
  return g;
}
const water = `
 varying vec2 q;
 uniform sampler2D grain;
 uniform float seconds,wet,daylight;
 void main(){
   float s=seconds*(1.+wet*.12);
   float run=q.y-s*.38;
   float a=texture2D(grain,vec2(q.x*2.4,run*.63)).a;
   float b=texture2D(grain,vec2(q.x*.64,run*.13)).a;
   float edge=smoothstep(.0,.16,min(q.x,1.-q.x)+.28*(b-.5));
   float white=smoothstep(.29,.68,a*.54+b*.46);
   float falls=smoothstep(-.12,.04,q.y);
   float pool=smoothstep(1.,1.02,q.y);
   float foam=clamp(white+.32*falls+.31*smoothstep(.63,.98,q.y)-pool*(q.y-1.)*.91,0.,1.);
   vec3 col=mix(vec3(.027,.31,.39),vec3(.84,1.,1.),foam)*mix(vec3(.09,.19,.34),vec3(1.),daylight);
   float alpha=edge*(.76+white*.24)*(1.-smoothstep(1.09,2.,q.y))*(.38+.62*smoothstep(-2.,-1.75,q.y));
   if(alpha<.03)discard;
   gl_FragColor=vec4(col,alpha);
   #include <colorspace_fragment>
 }`;
export function Cascade() {
  const group = useRef<T.Group>(null);
  const geo = useMemo(stream, []);
  const uniforms = useMemo(() => ({ grain, wet, daylight, seconds }), []);
  const seeds = useMemo(
    () => Float32Array.from({ length: 384 * 3 }, (_, i) => hash(i, 922)),
    [],
  );
  useFrame(({ camera }) => {
    group.current!.visible =
      Math.hypot(camera.position.x + 898, camera.position.z + 2498) < 2350;
  });
  return (
    <group ref={group} position={[-898, 0, -2498]}>
      <mesh geometry={geo} renderOrder={2}>
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={T.DoubleSide}
          vertexShader="varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
          fragmentShader={water}
        />
      </mesh>
      <points frustumCulled={false} renderOrder={3}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[seeds, 3]} />
        </bufferGeometry>
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`uniform float seconds;varying float opacity;void main(){
        float t=fract(position.z+seconds*(.32+position.y*.7));
        vec3 p=vec3((position.x-.5)*(41.+t*37.),59.+(6.+position.y*13.)*sin(3.14*t),27.+t*(14.+position.y*21.));
        opacity=sin(3.14*t);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((900.+position.y*3900.)/-mv.z,1.,128.);
        gl_Position=projectionMatrix*mv;
      }`}
          fragmentShader={`uniform float daylight;varying float opacity;void main(){
        float a=1.-smoothstep(.04,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(vec3(.8,.95,1.)*(.24+.76*daylight),a*opacity*.19);
        #include <colorspace_fragment>
      }`}
        />
      </points>
    </group>
  );
}
