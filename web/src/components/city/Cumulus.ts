import * as T from "three";
import { grain } from "./Surfaces";
import { seededRng } from "./utils/seededRng";

// Cumulus painted once into a wide picture. Each heap is hundreds of overlapping
// rounds, drawn from the back and top to the front and bottom. The picture keeps
// which way each round faces, not a colour, so the live sun lights it at any hour.
//   R, G  facing (left/right, up/down)    B  height within the cloud    A  cover
const WIDE = 4096,
  TALL = 1024;
/** Degrees of sky covered. The picture repeats twice around the horizon. */
export const SPAN = { across: 180, low: -3, high: 42 };

type Puff = [x: number, y: number, radius: number, height: number, soft: number, seed: number, formX: number, formY: number];

function heap(out: Puff[], x: number, base: number, wide: number, tall: number, seed: number) {
  let n = seed * 131;
  const rand = () => seededRng(++n * 7.13 + seed * 3.7);
  // Towers: the tallest stand behind, lower shoulders in front.
  const towers = Math.max(3, Math.round(wide / Math.max(2.2, tall * 0.3)));
  const list = Array.from({ length: towers }, (_, i) => {
    const f = towers < 2 ? 0 : i / (towers - 1) - 0.5;
    const top = tall * (1 - 1.9 * f * f - 0.55 * Math.abs(f)) * (0.72 + 0.4 * rand());
    return { x: x + f * wide * 0.86 + (rand() - 0.5) * wide * 0.07, top: Math.max(tall * 0.16, top) };
  }).sort((a, b) => b.top - a.top);
  const push = (px: number, py: number, r: number, level: number, soft: number) => {
    if (r < 0.34) return;
    // Which way this spot faces on the cloud as a whole.
    const fx = Math.max(-1, Math.min(1, (px - x) / (wide * 0.5))),
      fy = Math.max(-1, Math.min(1, ((py - base) / tall) * 2 - 0.75));
    out.push([px, py, r, level, soft, rand(), fx, fy]);
  };
  for (const tower of list) {
    const girth = Math.max(tall * 0.13, Math.min(tower.top * 0.34, wide * 0.2)) * (0.85 + 0.35 * rand());
    const rows = Math.max(2, Math.round(tower.top / (girth * 0.55)));
    for (let r = rows; r >= 0; r--) {
      const up = r / rows,
        y = base + tower.top * up * 0.93,
        // Heads bulge, waists narrow.
        size = girth * (0.62 + 0.46 * Math.sin(up * 2.6 + 0.5)) * (0.85 + 0.3 * rand());
      const lean = tower.x + (rand() - 0.5) * girth * 0.55;
      push(lean, y, size, up * (tower.top / tall), 0);
      const lumps = Math.min(9, 3 + Math.round(size * 1.3));
      for (let k = 0; k < lumps; k++) {
        const a = Math.PI * (1.12 - 1.24 * ((k + rand() * 0.9) / lumps)),
          small = size * (0.3 + 0.32 * rand()),
          reach = size * (0.74 + 0.22 * rand());
        const px = lean + Math.cos(a) * reach,
          py = y + Math.sin(a) * reach * 0.9;
        const level = Math.min(1, Math.max(0, (py - base) / tall));
        push(px, py, small, level, 0.55);
        // Crisp little florets along the rim.
        for (let q = 0; q < 2; q++) {
          const b = a + (rand() - 0.5) * 1.5,
            tiny = small * (0.36 + 0.3 * rand());
          push(px + Math.cos(b) * small * 0.8, py + Math.sin(b) * small * 0.8, tiny, level, 0.7);
        }
      }
    }
  }
}

function bank() {
  const out: Puff[] = [];
  const r = (i: number) => seededRng(i * 17.31 + 5);
  // A few giants, a broken range between them, and low distant rows in front.
  for (const [x, wide, tall, s] of [[24, 34, 30, 3], [83, 26, 21, 8], [139, 40, 34, 13]])
    heap(out, x, 1.5, wide, tall, s);
  for (let i = 0; i < 9; i++) heap(out, i * 20 + r(i) * 11, 1 + r(i + 40) * 2, 13 + 9 * r(i + 80), 6 + 7 * r(i + 60), 20 + i);
  for (let i = 0; i < 15; i++) heap(out, i * 12 + r(i + 9) * 7, -0.5, 10 + 6 * r(i + 30), 2.6 + 2.2 * r(i + 70), 50 + i);
  return out;
}

function drift() {
  const out: Puff[] = [];
  const r = (i: number) => seededRng(i * 23.7 + 91);
  for (let i = 0; i < 7; i++)
    heap(out, i * 25.7 + r(i) * 13, 11 + 18 * r(i + 20), 11 + 11 * r(i + 50), 3.4 + 3.4 * r(i + 80), 90 + i);
  return out;
}

function paint(gl: T.WebGLRenderer, puffs: Puff[]) {
  const target = new T.WebGLRenderTarget(WIDE, TALL, { depthBuffer: false, wrapS: T.RepeatWrapping });
  // Draw rounds near an edge on both sides, so the picture joins up with itself.
  const all: Puff[] = [];
  for (const p of puffs) {
    const x = ((p[0] % SPAN.across) + SPAN.across) % SPAN.across;
    all.push([x, ...p.slice(1)] as Puff);
    const reach = p[2] * 1.6;
    if (x < reach) all.push([x + SPAN.across, ...p.slice(1)] as Puff);
    if (x > SPAN.across - reach) all.push([x - SPAN.across, ...p.slice(1)] as Puff);
  }
  const quad = new T.PlaneGeometry(2.5, 2.5);
  const geometry = new T.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("place", new T.InstancedBufferAttribute(new Float32Array(all.flatMap((p) => p.slice(0, 3))), 3));
  geometry.setAttribute("kind", new T.InstancedBufferAttribute(new Float32Array(all.flatMap((p) => p.slice(3, 6))), 3));
  geometry.setAttribute("form", new T.InstancedBufferAttribute(new Float32Array(all.flatMap((p) => p.slice(6))), 2));
  geometry.instanceCount = all.length;
  const material = new T.ShaderMaterial({
    uniforms: { grain },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendEquationAlpha: T.MaxEquation,
    blendSrcAlpha: T.OneFactor,
    blendDstAlpha: T.OneFactor,
    vertexShader: `attribute vec3 place,kind;attribute vec2 form;varying vec2 p,f;varying vec3 k;varying vec2 at;
void main(){
 p=position.xy;k=kind;f=form;
 float squeeze=1./max(.5,cos(radians(place.y)));
 at=place.xy+position.xy*place.z*vec2(squeeze,1.);
 vec2 uv=vec2(at.x/${SPAN.across}.,(at.y-(${SPAN.low}.))/${SPAN.high - SPAN.low}.);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`,
    fragmentShader: `varying vec2 p,f;varying vec3 k;varying vec2 at;uniform sampler2D grain;
void main(){
 vec2 w=at*.06;
 float lump=texture2D(grain,w).a-.5,crinkle=texture2D(grain,w*3.7+k.z).a-.5;
 float r=length(p)*(1.+.34*crinkle+.20*lump);
 float edge=1.-smoothstep(.93,1.,r);
 if(edge<.004)discard;
 vec2 n=mix(p*(1.+.5*crinkle),f,.48);
 // Lower halves melt into the mass below them; only the lit crest stays crisp.
 float melt=mix(1.,smoothstep(-.50,.62,p.y+.4*lump),step(.01,k.y)*(.5+.5*k.y));
 gl_FragColor=vec4(clamp(n*.5+.5,0.,1.),clamp(k.x+p.y*.06,0.,1.),edge*melt);
}`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  const scene = new T.Scene();
  scene.add(mesh);
  const before = gl.getRenderTarget(),
    colour = gl.getClearColor(new T.Color()),
    alpha = gl.getClearAlpha();
  gl.setRenderTarget(target);
  gl.setClearColor(new T.Color().setRGB(0.5, 0.72, 0.5, T.LinearSRGBColorSpace), 0);
  gl.clear();
  gl.render(scene, new T.Camera());
  gl.setRenderTarget(before);
  gl.setClearColor(colour, alpha);
  geometry.dispose();
  quad.dispose();
  material.dispose();
  return target;
}

/** Paint both cloud pictures on this renderer. Call dispose() when done. */
export function paintClouds(gl: T.WebGLRenderer) {
  const far = paint(gl, bank()),
    near = paint(gl, drift());
  return {
    far: far.texture,
    near: near.texture,
    dispose() {
      far.dispose();
      near.dispose();
    },
  };
}
