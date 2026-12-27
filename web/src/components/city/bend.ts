import * as T from "three";

// The city is planned on a straight grid: traffic, physics and the map all rely
// on it. This module bends the drawn world so nobody sees that grid. Streets
// swing left and right, and the ground inland rises and dips a little.
//
// The bend is anchored to the camera: whatever is close is drawn exactly where
// the game thinks it is, and the view ahead always lines up with the way you
// look. So driving, shadows and collisions stay true while the street in front
// of you curves away.

const WAVES = {
  // Sideways swing of north-south streets by z, then of east-west streets by x.
  x: [[8.6, 0.0131, 0.6], [3.0, 0.0287, 2.1]],
  z: [[7.6, 0.0122, 1.9], [2.8, 0.0269, 0.4]],
};
const swing = (waves: number[][], t: number) => waves.reduce((s, [a, k, p]) => s + a * Math.sin(t * k + p), 0);
const lean = (waves: number[][], t: number) => waves.reduce((s, [a, k, p]) => s + a * k * Math.cos(t * k + p), 0);
const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Gentle hills under the city, level at the waterfront and round the park pond. */
export function bendLift(x: number, z: number) {
  const shore = Math.min(
    Math.max(Math.abs(x) - 450, Math.abs(z) - 1260),
    Math.max(Math.abs(x + 1150) - 450, Math.abs(z - 420) - 840),
    Math.max(Math.abs(x - 1140) - 455, Math.abs(z + 420) - 840),
  );
  const inland = step(-40, -250, shore) * step(130, 300, Math.hypot(x + 76, z + 180));
  return inland * (3.9 * Math.sin(x * 0.0061 + 1.2) + 3.7 * Math.sin(z * 0.0053 + 0.3) + 1.1 * Math.sin(x * 0.0093 + z * 0.0104));
}

// centre x, z; swing at the centre; cos, sin of the turn; lift at the centre; amount.
const state = new Float32Array(8);
state[4] = 1;
export const bendState = { value: state };
const forward = new T.Vector3();
/** Called just before a picture is drawn, once the bend is set for that camera. */
const listeners = new Set<(camera: T.Camera) => void>();
export function onAnchor(f: (camera: T.Camera) => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

/**
 * Anchor the bend to this camera. Amount 0 is the plain grid, 1 the full bend. `before` runs once it is set.
 * A film camera moves freely through a set, so there the bend is pinned to a fixed spot, `pin`, and the world holds still.
 */
export function anchorBend(camera: T.Camera, amount: number, before?: () => void, pin: { matrixWorld: T.Matrix4 } = camera) {
  const { elements: e } = pin.matrixWorld,
    x = e[12],
    z = e[14];
  forward.set(-e[8], 0, -e[10]);
  if (forward.lengthSq() < 1e-4) forward.set(-e[4], 0, -e[6]);
  const seen = Math.atan2(forward.x + amount * lean(WAVES.x, z) * forward.z, forward.z + amount * lean(WAVES.z, x) * forward.x);
  const turn = Math.atan2(forward.x, forward.z) - seen;
  state.set([x, z, swing(WAVES.x, z), swing(WAVES.z, x), Math.cos(turn), Math.sin(turn), bendLift(x, z), amount]);
  before?.();
  for (const f of listeners) f(camera);
}
export function releaseBend() {
  state.set([0, 0, 0, 0, 1, 0, 0, 0]);
}
/** The turn given to the world, so the sky can turn with it. */
export const bendTurn = () => Math.atan2(state[5], state[4]);

/** Where a place lies in the bent world before it is turned to face the reader. It never moves, whoever looks at it. */
export function bentSpot<P extends { x: number; y: number; z: number }>(x: number, z: number, out: P) {
  out.x = x + swing(WAVES.x, z);
  out.y = bendLift(x, z);
  out.z = z + swing(WAVES.z, x);
  return out;
}
/** Static bounds keep these offsets for their lifetime. The camera's rotation
 * and the transition to a straight world still apply every frame. */
export function bendOffset(p: T.Vector3) {
  return new T.Vector3(swing(WAVES.x, p.z), bendLift(p.x, p.z), swing(WAVES.z, p.x));
}

/** Where a point is drawn. For labels and static visibility tests. */
export function bendPoint(p: T.Vector3, offset?: T.Vector3) {
  const cx = state[0], cz = state[1], sx = state[2], sz = state[3];
  const cos = state[4], sin = state[5], lift = state[6], amount = state[7];
  if (!amount) return p;
  const x = p.x - cx + amount * ((offset ? offset.x : swing(WAVES.x, p.z)) - sx),
    z = p.z - cz + amount * ((offset ? offset.z : swing(WAVES.z, p.x)) - sz);
  p.y += amount * ((offset ? offset.y : bendLift(p.x, p.z)) - lift);
  p.x = cx + x * cos + z * sin;
  p.z = cz - x * sin + z * cos;
  return p;
}
const spot = new T.Vector3();
/** For drei's Html: put the label where its object is drawn. */
export function bentLabel(object: T.Object3D, camera: T.Camera, size: { width: number; height: number }) {
  bendPoint(spot.setFromMatrixPosition(object.matrixWorld)).project(camera);
  return [(spot.x * size.width + size.width) / 2, (-spot.y * size.height + size.height) / 2];
}

const f = (n: number) => n.toFixed(5);
const wave = (waves: number[][], v: string) => waves.map(([a, k, p]) => `${f(a)}*sin(${v}*${f(k)}+${f(p)})`).join("+");
const slope = (waves: number[][], v: string) => waves.map(([a, k, p]) => `${f(a * k)}*cos(${v}*${f(k)}+${f(p)})`).join("+");
/** Shader functions. A material that uses them also needs the bendState uniform. */
export const BEND_GLSL = `
uniform float bendState[8];
float bendLift(vec2 p){
  vec2 a=abs(p),b=abs(p-vec2(-1150.,420.)),c=abs(p-vec2(1140.,-420.));
  float shore=min(min(max(a.x-450.,a.y-1260.),max(b.x-450.,b.y-840.)),max(c.x-455.,c.y-840.));
  float inland=smoothstep(40.,250.,-shore)*smoothstep(130.,300.,length(p-vec2(-76.,-180.)));
  return inland*(3.9*sin(p.x*.0061+1.2)+3.7*sin(p.y*.0053+.3)+1.1*sin(p.x*.0093+p.y*.0104));
}
vec2 bendTurn(vec2 v){return vec2(v.x*bendState[4]+v.y*bendState[5],v.y*bendState[4]-v.x*bendState[5]);}
vec3 bendWorld(vec3 p){
  if(bendState[7]<=0.)return p;
  vec2 swing=vec2(${wave(WAVES.x, "p.z")},${wave(WAVES.z, "p.x")})-vec2(bendState[2],bendState[3]);
  vec2 at=bendTurn(p.xz-vec2(bendState[0],bendState[1])+bendState[7]*swing);
  return vec3(bendState[0]+at.x,p.y+bendState[7]*(bendLift(p.xz)-bendState[6]),bendState[1]+at.y);
}
// Cars keep their shape: move and turn the whole body, never stretch it.
vec3 bendBody(vec3 p,vec3 origin,vec2 fwd){
  if(bendState[7]<=0.)return p;
  vec3 o=bendWorld(origin);
  vec2 seen=normalize(fwd+bendState[7]*vec2((${slope(WAVES.x, "origin.z")})*fwd.y,(${slope(WAVES.z, "origin.x")})*fwd.x));
  float c=dot(seen,fwd),s=seen.x*fwd.y-seen.y*fwd.x;
  vec2 d=p.xz-origin.xz;
  float here=bendLift(origin.xz);
  vec2 rise=vec2(bendLift(origin.xz+vec2(3.,0.))-here,bendLift(origin.xz+vec2(0.,3.))-here)/3.;
  d=bendTurn(vec2(d.x*c+d.y*s,d.y*c-d.x*s));
  return vec3(o.x+d.x,o.y+p.y-origin.y+bendState[7]*dot(rise,p.xz-origin.xz),o.z+d.y);
}
`;

let installed = false;
/** Teach every built-in material to bend. Safe to call more than once. */
export function installBend() {
  if (installed) return;
  installed = true;
  // inkSite is the true place on the ground, before the bend, so drawn patterns never slide.
  T.ShaderChunk.clipping_planes_pars_vertex = BEND_GLSL + "varying vec3 inkSite;\n" + T.ShaderChunk.clipping_planes_pars_vertex;
  T.ShaderChunk.project_vertex = `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
inkSite = mvPosition.xyz;
#ifdef BEND_RIGID
  mat4 bendFrame = modelMatrix;
  #ifdef USE_INSTANCING
    bendFrame = modelMatrix * instanceMatrix;
  #endif
  vec2 bendFacing = normalize( bendFrame[ 2 ].xz + vec2( 0.0, 1e-5 ) );
  mvPosition.xyz = bendBody( mvPosition.xyz, bendFrame[ 3 ].xyz, bendFacing );
#else
  mvPosition.xyz = bendWorld( mvPosition.xyz );
#endif
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`;
  // Shadows are looked up where the surface is drawn.
  T.ShaderChunk.shadowmap_vertex =
    `
#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 )
  #ifdef BEND_RIGID
    vec4 bentPosition = vec4( bendBody( worldPosition.xyz, bendFrame[ 3 ].xyz, bendFacing ), 1.0 );
  #else
    vec4 bentPosition = vec4( bendWorld( worldPosition.xyz ), 1.0 );
  #endif
#endif
` + T.ShaderChunk.shadowmap_vertex.replace(/worldPosition \+ vec4\( shadowWorldNormal/g, "bentPosition + vec4( shadowWorldNormal");
  const sprite = T.ShaderLib.sprite;
  sprite.vertexShader = sprite.vertexShader.replace(
    "vec4 mvPosition = modelViewMatrix[ 3 ];",
    "vec4 mvPosition = viewMatrix * vec4( bendWorld( modelMatrix[ 3 ].xyz ), 1.0 );",
  );
  for (const lib of Object.values(T.ShaderLib) as { uniforms: Record<string, unknown> }[]) lib.uniforms.bendState = bendState;

  // Things are drawn a little away from where they are stored, so give the
  // out-of-view test some room or objects at the edge of the screen vanish.
  const inside = T.Frustum.prototype.intersectsSphere,
    wider = new T.Sphere();
  T.Frustum.prototype.intersectsSphere = function (sphere: T.Sphere) {
    if (!state[7]) return inside.call(this, sphere);
    const away = Math.hypot(sphere.center.x - state[0], sphere.center.z - state[1]);
    wider.center.copy(sphere.center);
    wider.radius = sphere.radius + Math.min(34, away * 0.24) + 6;
    return inside.call(this, wider);
  };
}

/** Pieces a box needs along one side so that it can follow the bend. */
export function bendPieces(length: number) {
  const need = length / 17;
  for (const n of [1, 2, 4, 8, 16, 32, 64]) if (need <= n) return n;
  return 96;
}
/** Sort box rows into groups that share a suitably divided box. */
export function bendGroups<R extends readonly unknown[]>(rows: readonly R[]) {
  const groups = new Map<string, { nx: number; nz: number; rows: R[] }>();
  for (const row of rows) {
    const nx = bendPieces(row[3] as number),
      nz = bendPieces(row[5] as number),
      key = nx + "x" + nz;
    if (!groups.has(key)) groups.set(key, { nx, nz, rows: [] });
    groups.get(key)!.rows.push(row);
  }
  return [...groups.values()];
}

/** Add ?bend=0 to compare with the plain grid. */
export const bendWanted = () => typeof window === "undefined" || new URLSearchParams(window.location.search).get("bend") !== "0";
