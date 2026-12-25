import * as T from "three";
import type { Street } from "@/lib/city/junctions";
import { FOOT, LEAN, REACH, rockFoot, type Place } from "@/lib/city/passEdges";
import { drawnLand, hash, land } from "@/lib/city/relief";
import { inked } from "../language";
import { ink3 } from "./rock";

/**
 * Azure Falls. The river comes through a notch in a banded cliff and drops into
 * the lake. The cliff is built from the same slabs as the walls of the pass and
 * follows the natural shore, a little way out, so the hill never shows in front.
 */
const { abs, exp, hypot, max, min, sin } = Math;
export const FALLS = { x: -898, z: -2476, pool: 58.2, lip: 144.6 } as const;
const HALF = 208, STEP = 8, MOUTH = -8;
const between = (l: number[], u: number) => { const f = min(l.length - 1.001, max(0, (u + HALF) / STEP)), i = Math.floor(f); return l[i]! + (l[i + 1]! - l[i]!) * (f - i); };
const soft = (l: number[], n: number) => l.map((_, i) => { let a = 0, w = 0; for (let d = -n; d <= n; d++) { const k = n + 1 - abs(d); a += l[min(l.length - 1, max(0, i + d))]! * k; w += k; } return a / w; });
type Cliff = { road: Street; foot: (u: number) => number; high: (u: number) => number; along: (u: number) => number };
let made: Cliff | null = null;
/** The line of the cliff foot, by distance to either side of the falls. */
function cliff(): Cliff {
  if (made) return made;
  const shore: number[] = [], brow: number[] = [];
  for (let u = -HALF; u <= HALF; u += STEP) {
    const x = FALLS.x + u;
    let z = FALLS.z + 60;
    while (z > FALLS.z - 60 && land(x, z) < FALLS.pool) z -= 2;
    shore.push(z);
    brow.push(land(x, z - 34) - FALLS.pool);
  }
  const line = soft(shore, 4).map((z) => z + 21), tops = soft(brow, 2), foot = (u: number) => between(line, u);
  const high = (u: number) => { const notch = max(0, 1 - Math.pow(abs(u - MOUTH) / 27, 4)), full = max(4, between(tops, u) + 5 + 5 * sin(u * 0.09 + 1)); return full + (min(full, FALLS.lip - FALLS.pool - 1.6) - full) * min(1, notch * 1.7); };
  const pts = line.map((z, i): [number, number, number] => [FALLS.x - HALF + i * STEP, FALLS.pool - 1.6, z + FOOT]), at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1]! + hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![2] - pts[i - 1]![2]));
  const side = pts.map((_, i): [number, number] => { const a = pts[max(0, i - 1)]!, b = pts[min(pts.length - 1, i + 1)]!, l = hypot(b[0] - a[0], b[2] - a[2]); return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l]; });
  const road = { id: "falls", index: -1, hw: 0, surface: "country", top: 0, ring: false, pts, side, at, length: at[at.length - 1]!, mouths: { "-1": [], "1": [] } } as Street;
  return (made = { road, foot, high, along: (u) => between(at, u) });
}
/** The foot of the cliff as a road that nobody drives on. The rock stands on its left side. */
export const cliffLine = () => cliff().road;
/** How high the rock stands along that line. It dips where the river comes over. */
export function cliffPlaces(road: Street, point: (s: number, offset: number) => readonly [number, number, number]): Place[] {
  const list: Place[] = [];
  for (let s = 0; s <= road.length; s += 6) {
    const [x, y] = point(s, 0), hill = REACH.map((o) => { const [a, , b] = point(s, -o); return drawnLand(a, b) - y; });
    list.push({ s, kind: "cut", y, top: cliff().high(x - FALLS.x), hill });
  }
  return list;
}
/** Strands of falling water: place along the cliff, width, and how far it leaps clear of the rock. Thin ones run down the ledges. */
const STRANDS: [number, number, number][] = [
  [MOUTH, 40, 0.55], [MOUTH - 9, 19, 0.85], [MOUTH + 9, 18, 0.8], [MOUTH + 1, 11, 1.1], [MOUTH - 18, 7, 1.02], [MOUTH + 17, 6, 1.05],
  [-52, 7.5, 0], [-63, 3.6, 0], [38, 9, 0], [50, 4, 0], [88, 5, 0], [-104, 4.6, 0],
];
/** Where the thin strands strike the pool. */
export const strandFeet = () => STRANDS.filter((s) => !s[2]).map(([x]) => [FALLS.x + x, cliff().foot(x) + 1.5] as const);
export function fallsGeometry() {
  const vertices: number[] = [], normal: number[] = [], run: number[] = [], kind: number[] = [], index: number[] = [], { foot, high, along } = cliff();
  const ribbon = (nx: number, ny: number, type: number, seed: number, wide: number, at: (u: number, v: number) => [number, number, number]) => {
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const k = vertices.length / 3;
      vertices.push(...at(i / nx, j / ny));
      normal.push(0, type ? 0.25 : 1, type ? 0.97 : 0);
      run.push(i / nx, j / ny);
      kind.push(type, seed, wide);
      if (i && j) index.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1);
    }
  };
  /** Distance of the rock face behind its foot at a height, at one place along the cliff. */
  const face = (u: number, h: number) => rockFoot(along(u), -1) - FOOT + LEAN * h;
  const crest = foot(MOUTH) - face(MOUTH, FALLS.lip - FALLS.pool);
  // The river above, down to the lip.
  ribbon(8, 40, 0, 0, 30, (u, v) => {
    const z = -2716 + (crest + 1.5 + 2716) * v, bend = 13 * sin((z + 2496) * 0.032) * (1 - v * v) + MOUTH * v * v, width = 27 + 7 * sin(v * 11) + 12 * v * v;
    return [FALLS.x + bend + (u - 0.5) * width, FALLS.lip + (1 - v) * 8.2, z];
  });
  STRANDS.forEach(([x, wide, leap], n) => {
    const seed = hash(n, 77), rows = leap ? 26 : 64, ledge = 9 + 4 * hash(n, 9), H = leap ? FALLS.lip + 0.4 - FALLS.pool : high(x) - 3 - 9 * hash(n, 5), base = foot(x);
    ribbon(4, rows, leap ? 1 : 2, seed, wide, (u, v) => {
      const h = H * (1 - v), rock = face(x, h) - 1.9;
      if (!leap) {
        // It drops straight from ledge to ledge. Lying on the slope it would look like a pole from the side.
        const over = h % ledge, rest = face(x, h - over + ledge * T.MathUtils.smoothstep(over, 0.8 * ledge, ledge)) - 1.9;
        // It spreads where it strikes a ledge and draws together again below.
        const w = wide * (0.62 + 0.24 * sin(h * 0.31 + seed * 11) + 0.42 * exp(-h / 9));
        return [FALLS.x + x + (u - 0.5) * w + 1.1 * sin(h * 0.055 + seed * 30), FALLS.pool + h - (v === 1 ? 0.6 : 0), base - rest + sin(u * Math.PI) * 0.4];
      }
      // The main fall leaps clear of the rock in a long curve.
      const jump = face(x, H) + 3 - (LEAN * H + 9) * Math.sqrt(v), o = rock + (min(rock, jump) - rock) * min(1, leap) - max(0, leap - 1) * 14 * v;
      return [FALLS.x + x + (u - 0.5) * wide * (0.86 + 0.34 * v * v) * (1 + 0.1 * sin(v * 8 + seed * 20)), FALLS.pool + h - (v === 1 ? 0.6 : 0), base - o + sin(u * Math.PI) * (0.4 + wide * 0.05)];
    });
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
  g.setAttribute("run", new T.Float32BufferAttribute(run, 2));
  g.setAttribute("kind", new T.Float32BufferAttribute(kind, 3));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}
const FALLING = /* glsl */ `
varying vec2 vRun;varying vec3 vKind;
vec4 fallTone_=vec4(0.);
void fallShape(){
  float t=inkAir.z;
  if(vKind.x>.5){
    // Threads that run faster further down, torn at both sides.
    float across=(vRun.x-.5)*vKind.z,run=pow(vRun.y,.68)*2.7-t*.62;
    float a=texture2D(inkNoise,vec2(across*.031+vKind.y*7.,run*.075)).a,b=texture2D(inkNoise,vec2(across*.115+vKind.y*3.,run*.060+.3)).a,c=texture2D(inkNoise,vec2(across*.33+vKind.y,run*.09)).a;
    float body=min(vRun.x,1.-vRun.x)*2.,torn=body*(1.+3./vKind.z)-(.16+.95*max(0.,b-.48)+.5*max(0.,a-.54)+.16*vRun.y);
    // Thin strands break into threads as they run down the ledges.
    if(vKind.x>1.5)torn=body-(.22+1.9*max(0.,a-.50)+1.2*max(0.,b-.52));
    if(torn<0.||vRun.y<.004)discard;
    // Dark gaps open where the sheet thins out.
    if(vKind.x<1.5&&a*.5+b*.5<.446-.05*vRun.y&&vRun.y>.10&&vKind.z>4.)discard;
    fallTone_=vec4(a*.34+b*.40+c*.26,torn,run,1.);
  }else{
    float n=texture2D(inkNoise,vec2(vRun.x*.42,vRun.y*1.3-t*.055)).a;
    if(min(vRun.x,1.-vRun.x)<.05+.16*(n-.35))discard;
    fallTone_=vec4(n,texture2D(inkNoise,vec2(vRun.x*1.6,vRun.y*2.7-t*.11)).a,vRun.y,0.);
  }
}
vec3 inkDraw(vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float facing,float open,float away){
  vec3 sun=mix(inkShade*1.35,inkSun,.30+.70*open),white=${ink3("#fbf6ea")}*sun,pale=${ink3("#bcd9d2")}*sun,blue=${ink3("#6fa9b0")}*sun,deep=${ink3("#2f7f8c")}*sun;
  float v=fallTone_.x,e=.003+fwidth(v)*.6;
  if(fallTone_.w<.5){
    vec3 c=mix(deep,blue,smoothstep(.47-e,.47+e,v));
    float f=fallTone_.y,fe=.004+fwidth(f)*.6;
    return mix(c,white,max(smoothstep(.615-fe,.615+fe,f),smoothstep(.66,.68,v+.3*smoothstep(.88,1.,fallTone_.z))));
  }
  vec3 c=mix(blue,pale,smoothstep(.478-e,.478+e,v));
  c=mix(c,white,smoothstep(.524-e,.524+e,v));
  // A few long pen lines follow the fall.
  float line=1.-smoothstep(.0016,.0016+e*1.2,abs(v-.500));
  c=mix(c,mix(inkInk,blue,.45),line*.55*(1.-smoothstep(260.,900.,away)));
  return mix(c,white,smoothstep(.86,.90,vRun.y+.10*(v-.45)));
}
`;
export function fallsMaterial() {
  const m = inked(new T.MeshLambertMaterial({ side: T.DoubleSide }), { true: true, line: 1 });
  m.defines!.INK_DRAW = "";
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 run;attribute vec3 kind;varying vec2 vRun;varying vec3 vKind;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvRun=run;vKind=kind;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <dithering_pars_fragment>", "#include <dithering_pars_fragment>\n" + FALLING)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfallShape();inkBase=vec3(.8);inkLine=1.;");
  };
  m.customProgramCacheKey = () => "ink-falls";
  return m;
}
