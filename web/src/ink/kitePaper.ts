import * as T from "three";
import { CELL, DYE, PATANG, patangHalf, type Dye, type Sheet } from "./build/kites";
import { inked } from "./language";
import { seen } from "./palette";

/**
 * The paper of the kites. All makes are painted by hand on one sheet, so every kite in the sky
 * shares one material. The same material lets the sun through the paper, bends it, and lights
 * it from inside after dark where a lamp hangs behind it.
 */
const SIDE = 384, TAU = Math.PI * 2;
type Ink2D = CanvasRenderingContext2D;
let sheet: T.CanvasTexture | null = null;

function outline(g: Ink2D) {
  g.beginPath();
  g.moveTo(0, 1);
  for (let i = 1; i <= 12; i++) g.lineTo(patangHalf(1 - i / 12), 1 - i / 12);
  g.lineTo(0, -1.12);
  g.lineTo(-1, 0);
  for (let i = 11; i >= 0; i--) g.lineTo(-patangHalf(1 - i / 12), 1 - i / 12);
  g.closePath();
}
/** The tools of the painter, for one square of the sheet. */
function brush(g: Ink2D) {
  const dye = (d: Dye) => seen(DYE[d]);
  const path = (points: readonly (readonly [number, number])[]) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const lined = (width: number) => { if (width) { g.strokeStyle = dye("ink"); g.lineWidth = width; g.stroke(); } };
  return {
    dye,
    shape(d: Dye, line: number, points: readonly (readonly [number, number])[]) { path(points); g.fillStyle = dye(d); g.fill(); lined(line); },
    band(d: Dye, top: number, low: number, line = 0.022) { path([[-2, top], [2, top], [2, low], [-2, low]]); g.fillStyle = dye(d); g.fill(); lined(line); },
    disc(d: Dye, x: number, y: number, r: number, line = 0.022, ry = r) { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, TAU); g.fillStyle = dye(d); g.fill(); lined(line); },
    /** Petals, or the points of a star, round a middle. */
    rays(d: Dye, x: number, y: number, n: number, r: number, R: number, line = 0.02, turn = 0, sharp = false) {
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * TAU, w = (Math.PI / n) * r * (sharp ? 1 : 1.1);
        g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-w, r);
        if (sharp) g.lineTo(0, R); else { g.quadraticCurveTo(-w * 1.9, (r + R) * 0.55, 0, R); g.quadraticCurveTo(w * 1.9, (r + R) * 0.55, w, r); }
        g.lineTo(w, r); g.closePath(); g.fillStyle = dye(d); g.fill(); lined(line); g.restore();
      }
    },
    stroke(d: Dye, width: number, points: readonly (readonly [number, number])[]) { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = dye(d); g.lineWidth = width; g.stroke(); },
  };
}
type Brush = ReturnType<typeof brush>;

const MAKE: Partial<Record<number, (b: Brush, g: Ink2D) => void>> = {
  // Your own kite: a sun like the ones on the trucks of Lahore, on crimson between two fields of indigo.
  [CELL.suraj](b) {
    b.band("crimson", 2, -2, 0);
    b.shape("indigo", 0.026, [[-2, 2], [2, 2], [2, 0.12], [0, 0.72], [-2, 0.12]]);
    b.shape("amber", 0.022, [[-2, 0.12], [0, 0.72], [2, 0.12], [2, 0.0], [0, 0.61], [-2, 0.0]]);
    b.shape("indigo", 0.026, [[-2, 0.1], [0, -0.7], [2, 0.1], [2, -2], [-2, -2]]);
    b.shape("amber", 0.022, [[-2, 0.1], [0, -0.7], [2, 0.1], [2, 0.21], [0, -0.58], [-2, 0.21]]);
    for (const k of [-1, 1]) {
      b.shape("amber", 0.024, [[k * 0.7, 0.6], [k * 0.7, -0.6], [k * 1.2, 0]]);
      b.disc("crimson", k * 0.82, 0, 0.06, 0.02);
      b.rays("cream", k * 0.53, 0, 6, 0.03, 0.12, 0.014);
    }
    b.rays("amber", 0, 0.02, 16, 0.2, 0.42, 0.018);
    b.rays("cream", 0, 0.02, 16, 0.16, 0.31, 0.014, Math.PI / 16);
    b.disc("teal", 0, 0.02, 0.2, 0.024);
    b.rays("cream", 0, 0.02, 8, 0.045, 0.165, 0.01, 0, true);
    b.disc("crimson", 0, 0.02, 0.055, 0.014);
    b.rays("cream", 0, -0.86, 5, 0.02, 0.1, 0.012, 0.3);
    b.rays("cream", 0, 0.83, 5, 0.012, 0.065, 0.01);
  },
  [CELL.chand](b) {
    b.band("teal", 2, -2, 0);
    b.band("cream", -0.52, -0.66);
    b.band("crimson", -0.66, -2);
    b.disc("cream", 0, 0.1, 0.38, 0.026); b.disc("teal", 0.13, 0.19, 0.31, 0.024);
    b.rays("saffron", 0.19, 0.24, 5, 0.05, 0.15, 0.014, 0.4, true);
    for (const k of [-1, 1]) b.shape("amber", 0.024, [[k * 0.68, 0.7], [k * 0.68, -0.7], [k * 1.3, 0]]);
  },
  [CELL.halves](b) {
    b.band("crimson", 2, -2, 0);
    b.shape("cream", 0.026, [[0, 2], [2, 2], [2, -2], [0, -2]]);
    for (const k of [-1, 1]) { b.disc(k > 0 ? "crimson" : "cream", k * 0.36, 0.06, 0.2, 0.024); b.disc(k > 0 ? "cream" : "crimson", k * 0.36, 0.06, 0.09, 0.018); }
    b.shape("indigo", 0.024, [[-0.3, 1], [0, 0.55], [0.3, 1]]);
  },
  [CELL.chequer](b) {
    b.band("indigo", 2, -2, 0);
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if ((i + j) % 2 === 0 && Math.abs(i) + Math.abs(j) < 5) b.shape((i + 8) % 4 === 2 ? "crimson" : "amber", 0.018, [[i * 0.15, j * 0.15 + 0.15], [i * 0.15 + 0.15, j * 0.15], [i * 0.15, j * 0.15 - 0.15], [i * 0.15 - 0.15, j * 0.15]]);
  },
  [CELL.arrows](b) {
    b.band("olive", 2, -2, 0);
    for (const [i, d] of (["cream", "crimson", "cream", "olive", "saffron"] as const).entries()) b.shape(d, 0.022, [[-2, -1.1 - i * 0.2], [0, 0.72 - i * 0.26], [2, -1.1 - i * 0.2], [2, -3], [-2, -3]]);
  },
  [CELL.stripes](b) {
    b.band("amber", 2, -2, 0);
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) b.shape("crimson", 0.022, [[x - 0.1, 2], [x + 0.1, 2], [x + 0.1, -2], [x - 0.1, -2]]);
    b.disc("cream", 0, 0.04, 0.24, 0.024); b.rays("indigo", 0, 0.04, 6, 0.04, 0.19, 0.012);
  },
  // Two painted eyes, against bad luck and other flyers.
  [CELL.eyes](b) {
    b.band("saffron", 2, -2, 0);
    b.band("crimson", -0.34, -2); b.shape("crimson", 0.024, [[-0.34, 1.2], [0, 0.42], [0.34, 1.2]]);
    for (const k of [-1, 1]) {
      b.shape("cream", 0.03, [[k * 0.1, 0.02], [k * 0.25, 0.2], [k * 0.46, 0.21], [k * 0.7, 0.03], [k * 0.46, -0.13], [k * 0.24, -0.13]]);
      b.disc("teal", k * 0.38, 0.05, 0.125, 0.02); b.disc("ink", k * 0.38, 0.05, 0.06, 0);
      b.stroke("ink", 0.045, [[k * 0.1, 0.26], [k * 0.3, 0.37], [k * 0.56, 0.32]]);
    }
  },
  [CELL.star](b) {
    b.band("plum", 2, -2, 0);
    b.rays("saffron", 0, 0.04, 8, 0.16, 0.5, 0.022, 0, true); b.disc("crimson", 0, 0.04, 0.18, 0.022); b.disc("cream", 0, 0.04, 0.08, 0.016);
    for (const k of [-1, 1]) b.shape("teal", 0.024, [[k * 0.7, 0.7], [k * 0.7, -0.7], [k * 1.3, 0]]);
    b.band("teal", -0.72, -2);
  },
  // The ghost of your best flight: the same kite, never coloured in.
  [CELL.sketch](b, g) {
    g.fillStyle = seen("#e9dfc9"); g.fillRect(-3, -3, 6, 6);
    const draw = (points: [number, number][], w = 0.02) => b.stroke("ink", w, points);
    draw([[-2, 0.12], [0, 0.72], [2, 0.12]]); draw([[-2, 0], [0, 0.61], [2, 0]]); draw([[-2, 0.1], [0, -0.7], [2, 0.1]]); draw([[-2, 0.21], [0, -0.58], [2, 0.21]]);
    for (const k of [-1, 1]) draw([[k * 0.7, 0.6], [k * 0.7, -0.6]]);
    g.strokeStyle = b.dye("ink");
    for (const r of [0.055, 0.2, 0.42]) for (const o of [0, 0.012]) { g.lineWidth = 0.013; g.beginPath(); g.ellipse(o, 0.02 + o, r, r * 0.97, 0, o * 30, TAU + 0.3); g.stroke(); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; draw([[0.2 * Math.cos(a), 0.02 + 0.2 * Math.sin(a)], [0.42 * Math.cos(a + 0.1), 0.02 + 0.42 * Math.sin(a + 0.1)]], 0.012); }
    for (let i = 0; i < 15; i++) { const x = 0.02 + i * 0.052; draw([[x, -1.1 + x], [x + 0.11, -0.62 + x * 0.68]], 0.011); draw([[x, 0.98 - x * 1.02], [x + 0.05, 0.7 - x * 0.35]], 0.009); }
  },
  [CELL.fish](b) {
    b.band("rust", 2, -2, 0);
    b.band("indigo", -0.5, -2); b.shape("cream", 0.02, [[-2, -0.42], [2, -0.42], [2, -0.5], [-2, -0.5]]);
    b.shape("cream", 0.028, [[-0.5, 0.09], [-0.28, 0.28], [0.06, 0.29], [0.3, 0.1], [0.56, 0.3], [0.5, 0.06], [0.56, -0.16], [0.3, 0.02], [0.06, -0.13], [-0.28, -0.12]]);
    for (let i = 0; i < 4; i++) b.stroke("ink", 0.018, [[-0.2 + i * 0.12, 0.24], [-0.14 + i * 0.12, 0.08], [-0.2 + i * 0.12, -0.08]]);
    b.disc("ink", -0.34, 0.12, 0.035, 0);
  },
  [CELL.cross](b) {
    b.band("cream", 2, -2, 0);
    b.shape("crimson", 0.026, [[-2, 0.2], [-0.16, 0.2], [-0.16, 2], [0.16, 2], [0.16, 0.2], [2, 0.2], [2, -0.16], [0.16, -0.16], [0.16, -2], [-0.16, -2], [-0.16, -0.16], [-2, -0.16]]);
    b.shape("teal", 0.024, [[0, 0.3], [0.28, 0.02], [0, -0.26], [-0.28, 0.02]]); b.disc("saffron", 0, 0.02, 0.09, 0.018);
  },
};

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = SIDE * 4;
  const g = c.getContext("2d")!, b = brush(g);
  g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  const square = (cell: number, left: number, low: number, w: number, h: number, draw: () => void) => {
    const x = (cell % 4) * SIDE, y = (3 - Math.floor(cell / 4)) * SIDE;
    g.save(); g.beginPath(); g.rect(x, y, SIDE, SIDE); g.clip();
    g.setTransform(SIDE / w, 0, 0, -SIDE / h, x - (left * SIDE) / w, y + SIDE + (low * SIDE) / h);
    draw(); g.restore();
  };
  for (const [key, draw] of Object.entries(MAKE)) {
    const cell = Number(key), grey = cell === CELL.sketch;
    square(cell, PATANG.left, PATANG.low, PATANG.size, PATANG.size, () => {
      // The fan first, then the body over it.
      g.fillStyle = grey ? seen("#e9dfc9") : b.dye(cell % 2 ? "amber" : "crimson"); g.fillRect(-3, -3, 6, 6);
      for (let i = -3; i <= 3; i++) b.stroke(grey || i % 2 ? "ink" : "cream", 0.02, [[0, -0.96], [i * 0.11, -1.52]]);
      b.stroke("ink", 0.035, [[-0.36, -1.46], [0, -1.51], [0.36, -1.46]]);
      g.save(); outline(g); g.clip(); draw!(b, g);
      // A sheet of paper is not one flat tone: folds from the packet, and the spars showing through.
      g.globalAlpha = 0.13; for (const x of [-0.5, 0.5]) b.stroke("ink", 0.012, [[x, 1], [x, -1.2]]); b.stroke("ink", 0.012, [[-1, -0.3], [1, -0.3]]);
      g.globalAlpha = 0.5; b.stroke("split", 0.05, [[0, 1], [0, -1.12]]); b.stroke("split", 0.045, Array.from({ length: 17 }, (_, i) => { const x = -1 + i / 8; return [x, 0.34 * (1 - x * x) - 0.04] as const; }));
      g.globalAlpha = 1; g.restore();
      outline(g); g.strokeStyle = b.dye("ink"); g.lineWidth = 0.055; g.stroke();
    });
  }
  square(CELL.ribbon, 0, 0, 1, 1, () => {
    b.band("crimson", 2, -2, 0);
    for (let i = -1; i < 5; i++) { b.shape("saffron", 0.03, [[0, i / 4 + 0.05], [0.5, i / 4 + 0.17], [1, i / 4 + 0.05], [1, i / 4 + 0.13], [0.5, i / 4 + 0.25], [0, i / 4 + 0.13]]); }
    for (const x of [0, 1]) b.stroke("ink", 0.17, [[x, -1], [x, 2]]);
  });
  // Two long panels of the lantern, foot below and crown above.
  for (const [cell, field, tone] of [[CELL.gore, "crimson", "teal"], [CELL.gore + 2, "saffron", "crimson"]] as const)
    square(cell, -0.5, 0, 1, 1, () => {
      const light: Dye = field === "crimson" ? "saffron" : "cream";
      b.band(field, 2, -2, 0);
      b.band("indigo", 0.09, -1, 0.012); b.band("cream", 0.13, 0.09, 0.01);
      b.band("indigo", 2, 0.88, 0.012); b.band("cream", 0.88, 0.85, 0.01);
      // A pointed arch with a cypress in it, and a sun above.
      b.shape(tone, 0.014, [[-0.36, 0.2], [-0.36, 0.42], [-0.28, 0.5], [0, 0.6], [0.28, 0.5], [0.36, 0.42], [0.36, 0.2]]);
      b.shape(light, 0.012, [[0, 0.56], [0.13, 0.36], [0.11, 0.27], [0.03, 0.24], [0.03, 0.21], [-0.03, 0.21], [-0.03, 0.24], [-0.11, 0.27], [-0.13, 0.36]]);
      g.save(); g.scale(1, 0.17); b.rays(light, 0, 4.3, 12, 0.16, 0.36, 0.018); b.disc(tone, 0, 4.3, 0.17, 0.018); g.restore();
      for (let i = -2; i <= 2; i++) b.shape("cream", 0.01, [[i * 0.2 - 0.09, 0.14], [i * 0.2, 0.19], [i * 0.2 + 0.09, 0.14]]);
      for (const x of [-0.5, 0.5]) b.stroke("ink", 0.05, [[x, 0], [x, 1]]);
    });
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export type Motion = "kite" | "bird" | "cloth";
/** How far a thing has faded into the air: 0 is the clearest thing in the sky. */
export function kitePaper(motion: Motion, { clear = true, calm = 0 }: { clear?: boolean; calm?: number } = {}) {
  sheet ??= paint();
  const m = inked(new T.MeshLambertMaterial({ map: sheet, vertexColors: true, side: T.DoubleSide, flatShading: true, fog: !clear }), { moves: true, true: true, line: 3, stroke: 0 });
  const uniforms = { calm: { value: calm }, beat: { value: 0 } };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
attribute vec3 wind;varying float vGlow;uniform vec4 inkAir;uniform float beat;
${motion === "kite" ? "attribute vec4 steer;" : ""}`)
      .replace("#include <uv_vertex>", `#include <uv_vertex>
vGlow=wind.z;
${motion === "kite" ? "if(uv.x<.25&&uv.y<.25)vMapUv=uv+vec2(mod(steer.w,4.),floor(steer.w*.25))*.25;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
${motion === "kite" ? `{ // The cross spar bows the paper; steering twists it, and the free edges shiver.
  vec2 q=position.xy;float edge=smoothstep(.35,1.05,abs(q.x)+max(0.,-q.y)*.75),fan=smoothstep(-.95,-1.5,q.y);
  transformed.z+=-.20*q.x*q.x*(1.+.35*abs(steer.x))+.30*steer.x*q.x*abs(q.x)+.22*steer.y*q.y*abs(q.y);
  transformed.z+=.035*edge*sin(inkAir.z*9.+steer.z+q.y*7.+q.x*3.)+.13*fan*sin(inkAir.z*7.+steer.z);
  transformed.x+=.10*fan*(sin(inkAir.z*3.1+steer.z)-steer.x);
}` : motion === "bird" ? `{ // The arm leads the stroke, the feathers and the tail follow late.
  float span=abs(position.x),tail=max(0.,position.z-.28),late=beat-span*1.5-max(0.,position.z)*1.1;
  transformed.y+=span*span*(.10+.46*sin(late))+.05*sin(beat+1.4)*(1.-span)+tail*(.10+.24*sin(beat-1.2-tail*3.1));
  transformed.x+=tail*.15*cos(beat*.7-tail*2.4)*(1.-span);
}` : `{ float w=inkAir.z*2.3+wind.y;
  transformed+=wind.x*vec3(.55*sin(w*.8+1.3),.34*sin(w*1.21),sin(w));
}`}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;uniform float calm;")
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
{ // Thin paper is as bright from behind as from the front, and a lamp behind it makes it glow.
  vec3 paper=diffuseColor.rgb,lamp=vec3(1.18,.98,.74);
  reflectedLight.directDiffuse=max(reflectedLight.directDiffuse,paper*inkSun*.72+paper*inkAir.x*vec3(.44,.39,.35));
  reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,paper*lamp*min(1.2,vGlow+.25),clamp(vGlow,0.,1.)*max(inkAir.x,inkOn*.6));
  reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,mix(inkHaze,inkLow,.45),calm);
  inkLine=mix(${motion === "bird" ? "1." : "3."},1.,smoothstep(.1,.5,calm));
}`);
  };
  m.customProgramCacheKey = () => "kite-paper-" + motion;
  m.userData.air = uniforms;
  return m;
}
/** Set how a paper is seen this moment. */
export function air(m: T.Material, beat: number, calm?: number) {
  const u = m.userData.air as { calm: { value: number }; beat: { value: number } };
  u.beat.value = beat;
  if (calm !== undefined) u.calm.value = calm;
}

export function cut(s: Sheet) {
  const g = new T.BufferGeometry(), n = s.dye.length, dye = new Float32Array(n * 3), c = new T.Color();
  s.dye.forEach((d, i) => c.set(seen(d)).toArray(dye, i * 3));
  // Paint that is already on the sheet must not be coloured twice.
  for (let i = 0; i < n; i++) if (s.uv[i * 2]! < 0.75 || s.uv[i * 2 + 1]! < 0.75) dye.fill(1, i * 3, i * 3 + 3);
  g.setAttribute("position", new T.Float32BufferAttribute(s.at, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(new Float32Array(n * 3).fill(0.577), 3));
  g.setAttribute("color", new T.BufferAttribute(dye, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(s.uv, 2));
  g.setAttribute("wind", new T.Float32BufferAttribute(s.wind, 3));
  return g;
}

/** Many kites in one drawing. */
export class Flock {
  mesh: T.InstancedMesh;
  private steer: T.InstancedBufferAttribute;
  private at = new T.Object3D();
  constructor(shape: Sheet, count: number, material: T.Material) {
    const g = cut(shape);
    this.steer = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    g.setAttribute("steer", this.steer);
    this.mesh = new T.InstancedMesh(g, material, count);
    this.mesh.frustumCulled = false;
  }
  put(i: number, x: number, y: number, z: number, size: number, turn: readonly [number, number, number], make: number, roll = 0, pitch = 0) {
    const o = this.at;
    o.position.set(x, y, z);
    o.rotation.set(turn[0], turn[1], turn[2]);
    o.scale.setScalar(size);
    o.updateMatrix();
    this.mesh.setMatrixAt(i, o.matrix);
    this.steer.setXYZW(i, roll, pitch, i * 1.9, make);
    this.mesh.instanceMatrix.needsUpdate = this.steer.needsUpdate = true;
  }
  /** A point of kite i, for the string that is tied to it. */
  tie(i: number, x: number, y: number, out: T.Vector3) {
    this.mesh.getMatrixAt(i, this.at.matrix);
    return out.set(x, y, 0).applyMatrix4(this.at.matrix);
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.dispose(); }
}

/** Slack strings, all in one drawing. */
export class Strings {
  lines: T.LineSegments;
  private p: T.BufferAttribute;
  private n = 0;
  constructor(most: number, material: T.Material) {
    const g = new T.BufferGeometry();
    this.p = new T.BufferAttribute(new Float32Array(most * 6), 3);
    g.setAttribute("position", this.p);
    this.lines = new T.LineSegments(g, material);
    this.lines.frustumCulled = false;
  }
  clear() { this.n = 0; }
  run(a: { x: number; y: number; z: number }, x: number, y: number, z: number, sag: number, steps: number) {
    for (let i = 0; i < steps && this.n + 2 <= this.p.count; i++) for (const t of [i / steps, (i + 1) / steps])
      this.p.setXYZ(this.n++, a.x + (x - a.x) * t, a.y + (y - a.y) * t - sag * 4 * t * (1 - t), a.z + (z - a.z) * t);
  }
  done() { this.lines.geometry.setDrawRange(0, this.n); this.p.needsUpdate = true; }
  dispose() { this.lines.geometry.dispose(); }
}
