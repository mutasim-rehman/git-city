import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CLEAR_VIEW, daylight, eyeLine, grain, seconds, sunVector, windStrength } from "./Surfaces";
import { painterlyCompile } from "./painterly";

// Broad trees drawn the way animated films paint them: a thick, twisting trunk,
// limbs you can follow, and separate leaf clusters stacked in layers. Every
// cluster has its own bright top and cool underside.
//
// One tree fills a unit box standing on the ground (y from 0 to 1), so a single
// row places trunk and leaves together and branches always end inside leaves.

type Cluster = [x: number, y: number, z: number, radius: number];
const FLAT = 0.68;

const ring = (n: number, reach: number, y: number, radius: number, turn: number, uneven: number): Cluster[] =>
  Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * Math.PI * 2 + uneven * Math.sin(i * 4.7 + turn);
    return [
      Math.cos(a) * reach * (1 + 0.13 * Math.sin(i * 3.1 + turn)),
      y + 0.055 * Math.sin(i * 5.3 + turn * 2),
      Math.sin(a) * reach * (1 + 0.13 * Math.cos(i * 2.7 + turn)),
      radius * (1 + 0.16 * Math.sin(i * 2.3 + turn)),
    ];
  });

const FORMS: Cluster[][] = [
  // A round, spreading crown.
  [...ring(6, 0.31, 0.5, 0.165, 0.4, 0.2), ...ring(4, 0.2, 0.69, 0.175, 1.1, 0.25), ...ring(2, 0.07, 0.85, 0.15, 0.2, 0), [0, 0.6, 0, 0.2]],
  // An older, wind-shaped tree with clear gaps between its shelves.
  [
    [-0.3, 0.45, 0.08, 0.16], [-0.16, 0.52, -0.24, 0.14], [0.33, 0.53, -0.02, 0.165], [0.14, 0.48, 0.29, 0.135],
    [-0.21, 0.69, 0.06, 0.16], [0.19, 0.74, -0.12, 0.165], [0.05, 0.71, 0.18, 0.13], [-0.03, 0.89, -0.02, 0.145],
    [0.42, 0.4, 0.13, 0.09], [-0.42, 0.36, -0.08, 0.085],
  ],
];

const mark = (g: T.BufferGeometry, y: number, radius: number) => {
  const p = g.attributes.position,
    tuft = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++)
    tuft[i] = T.MathUtils.clamp((p.getY(i) - y) / (radius * FLAT * 2) + 0.5, 0, 1);
  g.setAttribute("tuft", new T.BufferAttribute(tuft, 1));
  return g;
};

// The solid heart of a cluster. Close up it only fills gaps between leaves.
function heart([x, y, z, r]: Cluster, size: number, detail: number) {
  const g = new T.IcosahedronGeometry(r * size, detail);
  const p = g.attributes.position,
    n = g.attributes.normal,
    v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const swell = 1 + 0.13 * Math.sin(v.x * 40 / (r * 9) + x * 20) * Math.cos(v.z * 36 / (r * 9) + z * 20);
    v.multiplyScalar(swell);
    p.setXYZ(i, v.x + x, v.y * FLAT + y, v.z + z);
    v.normalize().lerp(new T.Vector3(x, (y - 0.55) * 0.8, z), 0.35).normalize();
    n.setXYZ(i, v.x, v.y + 0.1, v.z);
  }
  g.normalizeNormals();
  g.attributes.uv.array.fill(0);
  return mark(g, y, r);
}

// Leaf sprays laid over a cluster like shingles, thickest on top.
function sprays(form: Cluster[], per: number) {
  const pos: number[] = [],
    uv: number[] = [],
    nor: number[] = [],
    tuft: number[] = [];
  const out = new T.Vector3(),
    face = new T.Vector3(),
    side = new T.Vector3(),
    up = new T.Vector3(),
    q = new T.Vector3(),
    n = new T.Vector3();
  form.forEach(([x, y, z, r], c) => {
    for (let i = 0; i < per; i++) {
      const h = 1 - ((i + 0.5) / per) * 1.62,
        a = i * 2.39996 + c * 1.7,
        d = Math.sqrt(Math.max(0, 1 - h * h)),
        k = c * 31 + i;
      out.set(Math.cos(a) * d, h, Math.sin(a) * d);
      face.set(Math.sin(k * 12.9), 0.4 * Math.sin(k * 4.7), Math.cos(k * 7.3)).multiplyScalar(0.7).add(out).normalize();
      side.set(face.z, 0, -face.x).normalize();
      up.crossVectors(face, side);
      const size = r * (0.62 + 0.14 * Math.sin(k * 5.1));
      for (const [s, f] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        q.copy(out).multiplyScalar(r * 0.8).addScaledVector(side, s * size).addScaledVector(up, f * size);
        q.y *= FLAT + 0.08;
        pos.push(q.x + x, q.y + y, q.z + z);
        uv.push(0.5 + s * 0.49, 0.5 + f * 0.49);
        tuft.push(T.MathUtils.clamp(q.y / (r * FLAT * 2) + 0.5, 0, 1));
        n.copy(q).normalize().lerp(out, 0.55).lerp(new T.Vector3(x, (y - 0.55) * 0.8, z), 0.3).normalize();
        nor.push(n.x, n.y + 0.12, n.z);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("tuft", new T.Float32BufferAttribute(tuft, 1));
  g.normalizeNormals();
  return g;
}

// A round limb that follows a bent path and thins out.
function limb(path: T.Vector3[], radii: number[], sides: number, roots = 0) {
  const pos: number[] = [],
    index: number[] = [];
  const along = new T.Vector3(),
    u = new T.Vector3(),
    w = new T.Vector3();
  path.forEach((p, i) => {
    along.copy(path[Math.min(i + 1, path.length - 1)]).sub(path[Math.max(0, i - 1)]).normalize();
    u.set(1, 0, 0).addScaledVector(along, -along.x).normalize();
    w.crossVectors(along, u);
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2;
      const flare = 1 + (i === 0 ? roots * (0.5 + 0.5 * Math.cos(a * 3 + 0.6)) : 0) + 0.09 * Math.sin(a * 2 + i * 1.9);
      const r = radii[i] * flare;
      pos.push(p.x + (u.x * Math.cos(a) + w.x * Math.sin(a)) * r, p.y + (u.y * Math.cos(a) + w.y * Math.sin(a)) * r, p.z + (u.z * Math.cos(a) + w.z * Math.sin(a)) * r);
      if (i && s) {
        const k = i * (sides + 1) + s,
          b = k - sides - 1;
        index.push(b - 1, k - 1, k, b - 1, k, b);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function wood(form: Cluster[], near: boolean) {
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const trunk = near
    ? [v(0, -0.05, 0), v(0.004, 0.03, 0), v(0.026, 0.13, 0.012), v(-0.012, 0.24, 0.02), v(-0.02, 0.34, -0.012), v(0.012, 0.46, -0.006), v(0, 0.6, 0)]
    : [v(0, -0.05, 0), v(0.026, 0.13, 0.01), v(-0.02, 0.34, 0), v(0, 0.58, 0)];
  const girth = near ? [0.074, 0.055, 0.045, 0.043, 0.039, 0.027, 0.012] : [0.072, 0.047, 0.04, 0.012];
  const parts = [limb(trunk, girth, near ? 8 : 5, near ? 0.7 : 0.4)];
  form.slice(0, near ? form.length : 5).forEach(([x, y, z, r], i) => {
    const from = 0.2 + ((i * 0.37) % 1) * 0.2 + Math.max(0, y - 0.6) * 0.45,
      k = Math.min(1, Math.max(0, (from - 0.13) / 0.33));
    const start = v(0.02 - 0.03 * k, from, 0.012 - 0.02 * k),
      end = v(x * 0.9, y - r * FLAT * 0.35, z * 0.9),
      mid = start.clone().lerp(end, 0.45);
    // Limbs leave the trunk low and turn up, with an elbow on the way.
    mid.y -= 0.05 + 0.02 * Math.sin(i * 7);
    mid.x += 0.03 * Math.sin(i * 5.1);
    mid.z += 0.03 * Math.cos(i * 4.3);
    const thick = 0.017 + 0.012 * Math.abs(Math.sin(i * 2.9));
    if (near) {
      const elbow = mid.clone().lerp(end, 0.5).add(v(0.02 * Math.cos(i * 3), 0.022, 0.02 * Math.sin(i * 3)));
      parts.push(limb([start, mid, elbow, end], [thick * 1.25, thick, thick * 0.66, 0.004], 5));
    } else parts.push(limb([start, mid, end], [thick * 1.2, thick, 0.005], 3));
  });
  return mergeGeometries(parts)!;
}

export type TreeShape = { leaves: T.BufferGeometry[]; bark: T.BufferGeometry[] };
/** Two tree shapes, each at close, middle and far detail. */
export const TREE_SHAPES: TreeShape[] = FORMS.map((form) => {
  const close = mergeGeometries([...form.map((c) => heart(c, 0.8, 1)), sprays(form, 13)])!;
  const middle = mergeGeometries(form.slice(0, 9).concat(form.slice(-1)).map((c) => heart(c, 1.16, 0)))!;
  const broad: Cluster[] = [[-0.13, 0.52, 0.05, 0.29], [0.15, 0.57, -0.06, 0.28], [0, 0.78, 0, 0.21]];
  const far = mergeGeometries(broad.map((c) => heart(c, 1, 0)))!;
  const stick = limb([new T.Vector3(0, -0.05, 0), new T.Vector3(0, 0.5, 0)], [0.06, 0.03], 4);
  return { leaves: [close, middle, far], bark: [wood(form, true), wood(form, false), stick] };
});

// Single leaves fanned out from the middle, so clusters end in leaf tips.
function leafMask() {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  const leaf = (x: number, y: number, a: number, long: number, wide: number) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let j = Math.floor(y - long); j <= y + long; j++)
      for (let i = Math.floor(x - long); i <= x + long; i++) {
        if (i < 0 || j < 0 || i >= size || j >= size) continue;
        const u = ((i - x) * c + (j - y) * s) / long,
          v = (-(i - x) * s + (j - y) * c) / wide;
        // A pointed oval.
        if (Math.abs(v) < (1 - u * u) * (1 - 0.25 * u)) data[4 * (j * size + i) + 1] = 255;
      }
  };
  for (let i = 0; i < 230; i++) {
    const a = i * 2.39996,
      r = Math.sqrt((i + 0.5) / 230) * 98,
      lean = a + 0.7 * Math.sin(i * 7.7);
    leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r * 0.9, lean, 15 + 4 * Math.sin(i * 3.3), 6.5 + 1.6 * Math.cos(i * 2.1));
  }
  // The corner is solid, for the hearts of the clusters.
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) data[4 * (j * size + i) + 1] = 255;
  const map = new T.DataTexture(data, size, size);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

// Trunk and leaves share these bends, so they never come apart.
const POSE = `
  vec3 origin=instanceMatrix[3].xyz;
  mood=fract(sin(dot(floor(origin.xz),vec2(12.9898,78.233)))*43758.5453);
  float turn=mood*6.283;
  transformed.xz+=.075*position.y*vec2(sin(position.y*4.6+turn),cos(position.y*3.9+turn*1.7));
  transformed.y*=.93+.14*fract(mood*7.3);
  float gust=(1.+windStrength*1.4)*(sin(seconds*1.1+origin.x*.05+origin.z*.04)+.4*sin(seconds*2.3+origin.z*.09));
  transformed.x+=.008*gust*position.y*position.y;`;

export function leafMaterial(cutout: boolean) {
  const m = new T.MeshStandardMaterial({
    roughness: 0.95,
    alphaMap: cutout ? leafMask() : null,
    alphaTest: cutout ? 0.42 : 0,
    side: cutout ? T.DoubleSide : T.FrontSide,
  });
  m.customProgramCacheKey = () => "anime-leaf-" + Number(cutout);
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain, seconds, windStrength, sunVector, daylight, eyeLine });
    shader.vertexShader =
      "uniform float seconds,windStrength;attribute float tuft;varying vec3 canopy;varying float layer,rise,mood;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
  ${POSE}
  layer=tuft;rise=position.y;
  transformed+=.006*(1.+windStrength)*sin(seconds*2.6+position.zxy*31.+turn);
  canopy=(instanceMatrix*vec4(transformed,1.)).xyz;`,
      );
    shader.fragmentShader =
      CLEAR_VIEW +
      "uniform sampler2D grain;uniform vec3 sunVector;uniform float daylight;varying vec3 canopy;varying float layer,rise,mood;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
  {
    vec3 leaf=diffuseColor.rgb;
    float blossom=smoothstep(1.02,1.25,leaf.r/max(leaf.g,.001));
    leaf*=mix(mix(vec3(.88,1.,1.10),vec3(1.16,1.04,.80),mood),vec3(1.),blossom);
    vec2 p=canopy.xz+canopy.y*vec2(.61,-.74);
    float dab=texture2D(grain,p*.21).a-.5,fleck=texture2D(grain,p*.62).a-.5;
    clearView(vViewPosition,fleck);
    float t=layer*.70+rise*.24+.42*dab+.26*fleck;
    vec3 under=leaf*mix(vec3(.40,.60,.78),vec3(.74,.55,.80),blossom);
    vec3 lit=mix(leaf*vec3(1.50,1.34,.74)+vec3(.012,.022,0.),mix(leaf,vec3(1.,.87,.90),.62),blossom);
    vec3 paint=mix(under,leaf,smoothstep(.24,.46,t));
    paint=mix(paint,lit,smoothstep(.62,.84,t));
    diffuseColor.rgb=paint*(1.+.10*fleck);
  }`,
        )
        .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal=normalize(vNormal);")
        .replace(
          "#include <opaque_fragment>",
          `{
    // Sun glowing through the leaves when you look towards it.
    float through=pow(max(0.,dot(-normalize(vViewPosition),normalize(mat3(viewMatrix)*sunVector))),3.);
    outgoingLight+=diffuseColor.rgb*vec3(1.15,1.05,.55)*through*(.15+.7*layer)*.55*daylight;
  }
  #include <opaque_fragment>`,
        );
    painterlyCompile(shader, 0.18);
  };
  return m;
}

export function barkMaterial() {
  const m = new T.MeshStandardMaterial({ roughness: 0.96, color: "#7A5A48" });
  m.customProgramCacheKey = () => "anime-bark";
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain, seconds, windStrength, daylight, eyeLine });
    shader.vertexShader =
      "uniform float seconds,windStrength;varying vec3 stem;varying float rise,mood;\n" +
      shader.vertexShader
        // Bark keeps its own colour; the row colour belongs to the leaves.
        .replace("#include <color_vertex>", "")
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
  ${POSE}
  rise=position.y;stem=(instanceMatrix*vec4(transformed,1.)).xyz;`,
        );
    shader.fragmentShader =
      CLEAR_VIEW +
      "uniform sampler2D grain;varying vec3 stem;varying float rise,mood;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `{
    // Long vertical furrows, pale on the ridges, mossy at the foot.
    float furrow=texture2D(grain,vec2((stem.x+stem.z)*.55,stem.y*.055)).a-.5;
    float knot=texture2D(grain,vec2((stem.x-stem.z)*.3,stem.y*.16)).a-.5;
    clearView(vViewPosition,knot);
    diffuseColor.rgb*=mix(vec3(.88,.86,.98),vec3(1.12,1.02,.92),mood);
    diffuseColor.rgb*=1.+1.35*furrow+.5*knot;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.19,.07),smoothstep(.10,-.01,rise+.12*knot)*.55);
    // Branches inside the crown sit in its shade.
    diffuseColor.rgb*=mix(1.,.62,smoothstep(.34,.62,rise));
  }`,
      );
    painterlyCompile(shader, 0.2);
  };
  return m;
}
