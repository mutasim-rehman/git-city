import * as T from "three";
import type { Lamp } from "./build/press";
import { NO_POOLS, POOLS, inkUniforms } from "./language";

/**
 * A map of lamplight, seen from above. Every lamp in the world stamps its pool on it
 * once, and each drawn surface looks up how much light reaches it. A thousand lamps
 * cost no more than one, and their light slides over cars and people as they pass.
 *
 * The colour channels hold the light. Alpha holds the height of the floor under the lamps.
 */
const HUES = [
  [1, 0.46, 0.11], // amber
  [1, 0.57, 0.19], // gold
  [1, 0.31, 0.07], // ember
  [0.14, 0.8, 0.72], // teal
  [1, 0.2, 0.36], // rose
  [0.8, 0.92, 1], // pale
];
const { x: X, z: Z, w: W, d: D, dot, low, span } = POOLS;
const lists = new Map<string, readonly Lamp[]>();
let stale = true, next = 0, target: T.WebGLRenderTarget | null = null, owner: T.WebGLRenderer | null = null;

/** Put these lamps on the map under a name. Returns a function that takes them off again. */
export function shine(name: string, lamps: readonly Lamp[]) {
  lists.set(name, lamps);
  stale = true;
  return () => {
    if (lists.get(name) !== lamps) return;
    lists.delete(name);
    stale = true;
  };
}
/** The graphics card forgot everything: draw the map again. */
export const relight = () => { stale = true; };

const scene = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), was = new T.Color();
const stampInk = new T.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  transparent: true,
  // Light adds up. Where two floors meet, the lower one counts.
  blending: T.CustomBlending,
  blendEquation: T.AddEquation,
  blendSrc: T.OneFactor,
  blendDst: T.OneFactor,
  blendEquationAlpha: T.MinEquation,
  blendSrcAlpha: T.OneFactor,
  blendDstAlpha: T.OneFactor,
  vertexShader: `attribute vec4 lamp;attribute vec3 light;varying vec2 v;varying vec3 vLight;varying float vFloor;void main(){
    float r=lamp.w+${(dot * 1.7).toFixed(2)};v=position.xy*r/lamp.w;vLight=light;vFloor=(lamp.y-(${low.toFixed(2)}))/${span.toFixed(2)};
    vec2 at=(lamp.xz+position.xy*r-vec2(${X.toFixed(1)},${Z.toFixed(1)}))/vec2(${W.toFixed(1)},${D.toFixed(1)});gl_Position=vec4(at*2.-1.,0.,1.);}`,
  fragmentShader: `varying vec2 v;varying vec3 vLight;varying float vFloor;void main(){float f=max(0.,1.-dot(v,v));gl_FragColor=vec4(vLight*f*f*.5,vFloor);}`,
});
const sheet = new T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>(new T.InstancedBufferGeometry(), stampInk);
sheet.frustumCulled = false;
scene.add(sheet);

/** Draws the map again if a lamp has come or gone. Call it once a frame. */
export function drawPools(gl: T.WebGLRenderer) {
  if (owner !== gl) { owner = gl; stale = true; target?.dispose(); target = null; }
  const now = performance.now();
  if (stale && now > next) {
    stale = false;
    next = now + 300;
    let n = 0, i = 0;
    for (const l of lists.values()) n += l.length;
    const lamp = new Float32Array(n * 4), light = new Float32Array(n * 3);
    for (const l of lists.values())
      for (const [x, y, z, reach, power, hue] of l) {
        const c = HUES[hue] ?? HUES[0]!;
        lamp.set([x, y, z, reach], i * 4);
        light.set([c[0]! * power, c[1]! * power, c[2]! * power], i * 3);
        i++;
      }
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("lamp", new T.InstancedBufferAttribute(lamp, 4));
    g.setAttribute("light", new T.InstancedBufferAttribute(light, 3));
    g.instanceCount = n;
    sheet.geometry.dispose();
    sheet.geometry = g;
    target ??= new T.WebGLRenderTarget(W / dot, D / dot, { depthBuffer: false, generateMipmaps: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    const before = gl.getRenderTarget(), alpha = gl.getClearAlpha(), clear = gl.autoClear;
    gl.getClearColor(was);
    gl.setClearColor(0x000000, 1);
    gl.autoClear = true;
    gl.setRenderTarget(target);
    gl.render(scene, eye);
    gl.setRenderTarget(before);
    gl.setClearColor(was, alpha);
    gl.autoClear = clear;
  }
  inkUniforms.inkPools.value = target?.texture ?? NO_POOLS;
}
