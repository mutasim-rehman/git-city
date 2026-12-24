"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { openLand } from "@/game/airspace";
import { surface, urban, nearestPass, hash } from "@/lib/city/relief";
import { onGaragePlot } from "@/lib/city/garages";
import { nearestNetworkRoad } from "@/lib/city/roadNetwork";
import { daylight, grain, seconds, sunVector, windStrength } from "./Surfaces";
import type { Climate } from "./Climate";

// A carpet of real grass blades that follows the player across open country,
// with wild flowers in the same drifts the ground is painted with. Beyond its
// edge the painted meadow takes over, so nothing pops.
const CELL = 12,
  REACH = 7,
  TUFTS = 34,
  SLOTS = (REACH * 2 + 1) ** 2;

function tuft() {
  const pos: number[] = [],
    tip: number[] = [],
    index: number[] = [];
  const blade = (x: number, z: number, a: number, tall: number, lean: number, wide: number) => {
    const c = Math.cos(a),
      s = Math.sin(a),
      k = pos.length / 3;
    // Three levels make a blade that curves over.
    for (const [h, w] of [[0, 1], [0.55, 0.72]] as const) {
      const out = lean * h * h;
      pos.push(x + c * out - s * wide * w, tall * h, z + s * out + c * wide * w, x + c * out + s * wide * w, tall * h, z + s * out - c * wide * w);
      tip.push(h, 0, h, 0);
    }
    pos.push(x + c * lean, tall, z + s * lean);
    tip.push(1, 0);
    index.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 2, k + 3, k + 4);
  };
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996,
      r = 0.09 * Math.sqrt(i);
    blade(Math.cos(a) * r, Math.sin(a) * r, a + 0.5 * Math.sin(i * 5), 0.62 + 0.38 * Math.abs(Math.sin(i * 3.7)), 0.2 + 0.24 * Math.abs(Math.cos(i * 2.3)), 0.034);
  }
  // One flower. Tufts without a flower fold it away in the vertex shader.
  const k = pos.length / 3,
    top = 1.02;
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2,
      b = a + 0.62;
    pos.push(0, top, 0, Math.cos(a) * 0.17, top + 0.05, Math.sin(a) * 0.17, Math.cos(b) * 0.17, top + 0.05, Math.sin(b) * 0.17);
    tip.push(1, 2, 1, 1, 1, 1);
    index.push(k + p * 3, k + p * 3 + 2, k + p * 3 + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("tip", new T.Float32BufferAttribute(tip, 2));
  g.setIndex(index);
  return g;
}

function blades() {
  const m = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide });
  m.customProgramCacheKey = () => "meadow";
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain, seconds, windStrength, sunVector, daylight });
    shader.vertexShader =
      "uniform sampler2D grain;uniform float seconds,windStrength;attribute vec2 tip;varying vec3 tone;varying float lift;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  vec3 root=instanceMatrix[3].xyz;vec2 at=root.xz;
  float pick=fract(sin(dot(floor(at*3.),vec2(12.99,78.23)))*43758.5);
  // The same colour recipe as the painted ground.
  vec2 bend=vec2(texture2D(grain,at*.0016).a,texture2D(grain,at*.0016+.37).a)-.5;
  vec2 st=at+root.y*vec2(.38,-.44)+bend*60.;
  float light=(texture2D(grain,at*.0021+bend*.2).a-.5)*1.15+(texture2D(grain,st*.013).a-.5)*.55;
  vec3 ground=mix(vec3(.082,.260,.108),vec3(.235,.455,.115),smoothstep(-.26,.14,light));
  ground=mix(ground,vec3(.420,.585,.165),smoothstep(.08,.36,light)*.8);
  tone=mix(ground*.92,ground*vec3(1.45,1.28,1.05)+vec3(.03,.035,0.),tip.x*tip.x);
  lift=tip.x;
  float drift=smoothstep(.06,.20,texture2D(grain,at*.0074+.53).a-.5);
  if(tip.y>.5){
    float shown=step(.80-.42*drift,pick)*step(.02,drift+step(.965,pick));
    transformed*=shown;
    float kind=fract(pick*17.3);
    vec3 petal=kind<.42?vec3(.98,.95,.93):kind<.68?vec3(.95,.50,.66):kind<.88?vec3(.98,.80,.26):vec3(.62,.55,.93);
    tone=tip.y>1.5?mix(vec3(.98,.72,.16),petal,step(.68,kind)*step(kind,.88)):petal;
  }
  float away=distance(cameraPosition.xz,at);
  transformed*=1.-smoothstep(52.,80.,away);
  float gust=texture2D(grain,at*.006-seconds*vec2(.020,.012)).a;
  float sway=(.10+.55*gust*gust)*(1.+windStrength)+.05*sin(seconds*3.1+at.x*.9+at.y*.7);
  transformed.xz+=vec2(.8,.45)*sway*tip.x*tip.x*.62;`,
      );
    shader.fragmentShader =
      "uniform vec3 sunVector;uniform float daylight;varying vec3 tone;varying float lift;\n" +
      shader.fragmentShader
        .replace("#include <color_fragment>", "diffuseColor.rgb=tone;")
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal=normalize(vNormal);")
        .replace(
          "#include <opaque_fragment>",
          `{
    float through=pow(max(0.,dot(-normalize(vViewPosition),normalize(mat3(viewMatrix)*sunVector))),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.1,1.1,.5)*through*lift*.7*daylight;
  }
  #include <opaque_fragment>`,
        )
        // Hardly any ink on single blades (see Print.tsx).
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n gl_FragColor.a=.10;");
  };
  return m;
}

export function Meadow() {
  const mesh = useRef<T.InstancedMesh>(null);
  const geometry = useMemo(tuft, []);
  const material = useMemo(blades, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  // Which patch of land each slot of the mesh currently shows.
  const shown = useRef({ slot: new Int32Array(SLOTS * 2).fill(1e9), queue: [] as number[], x: 1e9, z: 1e9 });
  const o = useMemo(() => new T.Object3D(), []);
  useFrame(({ camera }) => {
    const m = mesh.current;
    if (!m) return;
    const s = shown.current,
      cx = Math.floor(camera.position.x / CELL),
      cz = Math.floor(camera.position.z / CELL);
    m.visible = camera.position.y - openLand(camera.position.x, camera.position.z) < 70;
    if (!m.visible) return;
    const span = REACH * 2 + 1,
      wrap = (n: number) => ((n % span) + span) % span;
    if (cx !== s.x || cz !== s.z) {
      s.x = cx;
      s.z = cz;
      s.queue.length = 0;
      for (let i = -REACH; i <= REACH; i++)
        for (let j = -REACH; j <= REACH; j++) {
          const k = wrap(cx + i) * span + wrap(cz + j);
          if (s.slot[k * 2] !== cx + i || s.slot[k * 2 + 1] !== cz + j) s.queue.push(i * i + j * j, cx + i, cz + j);
        }
    }
    // A few patches per frame, nearest first, so driving fast never stutters.
    for (let done = 0; done < 5 && s.queue.length; done++) {
      let best = 0;
      for (let i = 3; i < s.queue.length; i += 3) if (s.queue[i] < s.queue[best]) best = i;
      const [, gx, gz] = s.queue.splice(best, 3);
      const k = wrap(gx) * span + wrap(gz);
      s.slot[k * 2] = gx;
      s.slot[k * 2 + 1] = gz;
      const midX = (gx + 0.5) * CELL,
        midZ = (gz + 0.5) * CELL;
      const outside = urban(midX, midZ) > 9,
        clear = outside && nearestPass(midX, midZ).distance > 24 && nearestNetworkRoad(midX, midZ).distance > 26;
      for (let n = 0; n < TUFTS; n++) {
        const x = (gx + hash(gx * 7 + n, gz * 3)) * CELL,
          z = (gz + hash(gx * 5, gz * 11 + n)) * CELL;
        let size = 0;
        if (outside) {
          const y = openLand(x, z);
          size = 0.95 + 1.0 * hash(x, z);
          const rise = Math.abs(openLand(x + 1.5, z) - y) + Math.abs(openLand(x, z + 1.5) - y);
          if (rise > 1.7 || y < surface(x, z) + 0.7 || y > 330) size = 0;
          if (size && onGaragePlot(x, z, 0.6)) size = 0;
          if (size && !clear) {
            const net = nearestNetworkRoad(x, z);
            if (nearestPass(x, z).distance < 12.6 || net.distance < net.width * 0.55 + 3) size = 0;
          }
          o.position.set(x, y - 0.05, z);
        }
        o.rotation.y = n * 2.4;
        o.scale.set(size * 1.5, size, size * 1.5);
        o.updateMatrix();
        m.setMatrixAt(k * TUFTS + n, o.matrix);
      }
      m.instanceMatrix.addUpdateRange(k * TUFTS * 16, TUFTS * 16);
      m.instanceMatrix.needsUpdate = true;
    }
  });
  return <instancedMesh ref={mesh} args={[geometry, material, SLOTS * TUFTS]} frustumCulled={false} receiveShadow />;
}

// Blossom petals and loose leaves riding the wind around the player.
export function Petals({ a }: { a: Climate }) {
  const count = 110;
  const mesh = useRef<T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>>(null);
  const geometry = useMemo(() => {
    const quad = new T.PlaneGeometry(1, 1),
      g = new T.InstancedBufferGeometry();
    g.index = quad.index;
    g.setAttribute("position", quad.attributes.position);
    g.setAttribute("seed", new T.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => hash(i, 611)), 4));
    g.instanceCount = count;
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const uniforms = useMemo(() => ({ seconds, daylight, strength: { value: 1 } }), []);
  useFrame(() => {
    const u = mesh.current?.material.uniforms;
    if (u) u.strength.value = Math.max(0, 1 - a.rain * 1.4) * (1 - a.snow);
  });
  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false} renderOrder={4}>
      <shaderMaterial
        uniforms={uniforms}
        side={T.DoubleSide}
        transparent
        depthWrite={false}
        vertexShader={`attribute vec4 seed;uniform float seconds,strength;varying vec2 p;varying float kind,fade;
void main(){
  p=position.xy*2.;kind=seed.w;
  vec3 box=vec3(64.,24.,64.);
  float t=seconds*(.7+.6*seed.y);
  vec3 at=seed.xyz*box*7.3+vec3(t*2.1+1.6*sin(t*.9+seed.w*40.),-t*(.62+.5*seed.z),t*1.1+1.4*cos(t*.7+seed.x*30.));
  at=mod(at-cameraPosition,box)-box*.5;
  fade=(1.-smoothstep(.36,.5,max(abs(at.x),abs(at.z))/box.x))*smoothstep(5.,11.,length(at))*strength;
  // Each petal tumbles about its own axis.
  float a=t*(1.4+seed.x*2.)+seed.y*9.,b=t*(1.1+seed.z)+seed.w*7.;
  vec3 u=vec3(cos(a),sin(a)*.5,sin(a)*.86),v=normalize(vec3(-sin(b)*.6,cos(b),sin(b)*.8));
  float size=.075+.06*seed.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+at+(u*position.x+v*position.y*1.35)*size*step(.001,fade)*2.,1.);
}`}
        fragmentShader={`uniform float daylight;varying vec2 p;varying float kind,fade;
void main(){
  float shape=length(vec2(p.x*(1.25+.5*p.y),p.y));
  if(shape>1.)discard;
  vec3 col=kind<.62?mix(vec3(1.5,.72,.95),vec3(1.7,1.15,1.28),p.y*.5+.5):mix(vec3(.55,.85,.24),vec3(1.2,1.1,.35),step(.84,kind));
  gl_FragColor=vec4(col*mix(vec3(.16,.2,.4),vec3(1.),daylight),fade*.95);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`}
      />
    </mesh>
  );
}
