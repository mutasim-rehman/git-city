import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { FINISH, dryAir, leanRain } from "@/ink/Finish";
import { inkUniforms, protectLines } from "@/ink/language";
import { disc, halton, shuffled } from "./camera";

/**
 * The film stock. A game draws one picture and shows it. A film camera keeps its
 * shutter open while the world moves, and lets light in through every part of its
 * lens. So each film frame here is the sum of many pictures, taken a moment apart
 * and through different points of the lens, added up as light. Motion blur, soft
 * focus and clean pen lines all come out of that one sum. None of it is painted on.
 */

export type Grade = {
  /** Brightness, 1 leaves it alone. */
  exposure: number;
  contrast: number;
  colour: number;
  /** Pushes the shadows and the lights towards a colour. */
  low: [number, number, number];
  high: [number, number, number];
  /** Darker corners, 0 to 1. */
  corners: number;
  /** Light that spills round lamps and the sun. */
  halo: number;
  grain: number;
  /** How much brighter than paper lamps are. It decides how they smear when they blur. */
  punch: number;
  /** Fade to black, 1 is the full picture. */
  fade: number;
  /** Pen width. */
  pen: number;
  crisp: number;
};
export const PLAIN: Grade = { exposure: 1, contrast: 1.06, colour: 1.02, low: [0, 0, 0], high: [0, 0, 0], corners: 0.16, halo: 0.1, grain: 0.012, punch: 0.72, fade: 1, pen: 1.25, crisp: 0.22 };

const FLAT = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const LIGHT = /* glsl */ `
// The finished drawing is paper: it stops at white. Lamps are brighter than paper, so give them that back before anything is added up.
vec3 toLight(vec3 c,float punch){c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));return c/(1.-punch*max(c.r,max(c.g,c.b)));}
vec3 toPaper(vec3 c,float punch){c/=1.+punch*max(c.r,max(c.g,c.b));c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}
`;
/** Adds one picture to the frame. Between two points of the lens a small blur fills the gaps, so soft shapes never fall apart into copies. */
const ADD = LIGHT + /* glsl */ `
varying vec2 v;uniform sampler2D picture,depthMap;uniform vec2 pixel,planes;uniform float weight,punch,focus,fill;
float inv(vec2 p){return (1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y))/planes.x;}
void main(){
  vec3 c=toLight(texture2D(picture,v).rgb,punch);
  float mine=fill*abs(1./focus-inv(v));
  if(fill>0.){
    float r=clamp(mine,0.,9.);vec3 sum=c;float n=1.;
    // A soft thing in front spills over a sharp one behind it, never the other way round.
    float widest=max(r,min(9.,fill*abs(1./focus-max(inv(v+pixel*vec2(4.,0.)),max(inv(v-pixel*vec2(4.,0.)),max(inv(v+pixel*vec2(0.,4.)),inv(v-pixel*vec2(0.,4.))))))));
    if(widest>.6)for(int i=0;i<12;i++){
      float a=float(i)*2.39996323,d=widest*sqrt((float(i)+.7)/12.);
      vec2 p=v+vec2(cos(a),sin(a))*d*pixel;
      float k=smoothstep(d-1.,d+.2,min(9.,fill*abs(1./focus-inv(p))));
      sum+=toLight(texture2D(picture,p).rgb,punch)*k;n+=k;
    }
    c=sum/n;
  }
  gl_FragColor=vec4(c*weight,weight);
}`;
const SHRINK = /* glsl */ `
varying vec2 v;uniform sampler2D picture;uniform vec2 pixel;uniform float first,total;
void main(){
  vec3 c=vec3(0.);float n=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    float w=(2.-abs(float(i)))*(2.-abs(float(j)));vec3 s=texture2D(picture,v+vec2(float(i),float(j))*pixel).rgb/total;
    // Only what is brighter than paper spills.
    if(first>.5){float m=max(s.r,max(s.g,s.b));s*=smoothstep(.55,2.2,m);}
    c+=s*w;n+=w;
  }
  gl_FragColor=vec4(c/n,1.);
}`;
const PRINT = LIGHT + /* glsl */ `
varying vec2 v;uniform sampler2D sum,h0,h1,h2,h3;uniform vec2 pixel,size,margin;
uniform float total,exposure,contrast,colour,corners,halo,grain,punch,fade,crisp,seed,steps,shape;uniform vec3 low,high;
float chance(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 light(vec2 p){return texture2D(sum,p).rgb/total;}
void main(){
  // The picture was drawn a little too large. Here its margin is cut off.
  vec2 w=(v*size+margin)*pixel;
  vec3 c=light(w);
  if(crisp>0.){vec3 near=.25*(light(w+vec2(pixel.x,0.))+light(w-vec2(pixel.x,0.))+light(w+vec2(0.,pixel.y))+light(w-vec2(0.,pixel.y)));
    // Sharpen on paper, not in light, or lamps would grow dark rings.
    vec3 a=toPaper(c,punch),b=toPaper(near,punch);c=toLight(clamp(a+(a-b)*crisp,0.,.998),punch);}
  c+=halo*(.45*texture2D(h0,w).rgb+.30*texture2D(h1,w).rgb+.17*texture2D(h2,w).rgb+.10*texture2D(h3,w).rgb);
  vec2 q=(v-.5)*vec2(shape,1.);
  float edge=1.-corners*smoothstep(.35,1.32,length(q)/.5/1.6);
  c*=exposure*edge*edge*fade;
  c=toPaper(c,punch);
  // A gentle curve round the middle, so the darks stay open and the lights keep their colour.
  float y=dot(c,vec3(.299,.587,.114));
  vec3 s=c*c*(3.-2.*c);
  c=mix(c,s,(contrast-1.)*2.);
  float z=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(z),c,colour);
  c+=low*(1.-smoothstep(0.,.55,y))*fade+high*smoothstep(.45,1.,y)*fade;
  float n=chance(v*size+seed)+chance(v*size+seed*1.7+11.)-1.;
  c+=n*grain*(1.-.6*abs(2.*y-1.))*fade;
  // Half a step of noise hides the steps of the file format.
  float d=chance(v*size+seed*3.1+5.)-chance(v*size+seed*2.3+9.);
  gl_FragColor=vec4(clamp(c+d/steps,0.,1.),1.);
}`;

export type Shutter = {
  /** Moments per frame, and points of the lens per moment. */
  moments: number;
  points: number;
};

export function filmStock(gl: T.WebGLRenderer) {
  const c = gl.getContext() as WebGL2RenderingContext;
  protectLines(c);
  const corner = c.getExtension("WEBGL_provoking_vertex");
  corner?.provokingVertexWEBGL(corner.FIRST_VERTEX_CONVENTION_WEBGL);
  if (!c.getExtension("EXT_color_buffer_float") || !c.getExtension("EXT_float_blend")) console.error("This graphics card cannot add light in full precision.");
  c.getExtension("OES_texture_float_linear");
  gl.debug.checkShaderErrors = true;

  const off = { depthBuffer: false, generateMipmaps: false } as const;
  const buffer = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) });
  const drawing = new T.WebGLRenderTarget(1, 1, { ...off, type: T.HalfFloatType });
  const sum = new T.WebGLRenderTarget(1, 1, { ...off, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const halos = [0, 1, 2, 3].map(() => [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { ...off, type: T.HalfFloatType })));
  const proof = new T.WebGLRenderTarget(1, 1, off);
  // Ten bits a colour, so a dusk sky does not break into bands.
  const print = new T.WebGLRenderTarget(1, 1, { ...off, internalFormat: "RGB10_A2", type: "UNSIGNED_INT_2_10_10_10_REV" as unknown as T.TextureDataType });

  const uniforms = {
    ...inkUniforms,
    sceneColor: { value: buffer.texture }, depthMap: { value: buffer.depthTexture }, pixel: { value: new T.Vector2() }, planes: { value: new T.Vector2() },
    invProjection: { value: new T.Matrix4() }, cameraWorld: { value: new T.Matrix4() }, width: { value: 1 },
    fallWay: { value: new T.Vector3(0, -1, 0) }, fallAhead: { value: new T.Vector3(0, 0, -1) }, fallAt: { value: new T.Vector2() }, rich: { value: 1 },
  };
  const paint = (fragmentShader: string, u: Record<string, T.IUniform>, extra: Partial<T.ShaderMaterialParameters> = {}) => new FullScreenQuad(new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: FLAT, fragmentShader, ...extra }));
  const ink = paint(FINISH, uniforms);
  const add = { picture: { value: drawing.texture }, depthMap: { value: buffer.depthTexture }, pixel: uniforms.pixel, planes: uniforms.planes, weight: { value: 1 }, punch: { value: 0.7 }, focus: { value: 10 }, fill: { value: 0 } };
  const adder = paint(ADD, add, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor, transparent: true });
  const less = { picture: { value: sum.texture as T.Texture }, pixel: { value: new T.Vector2() }, first: { value: 0 }, total: { value: 1 } };
  const shrink = paint(SHRINK, less);
  const last = {
    sum: { value: sum.texture }, h0: { value: halos[0]![0]!.texture }, h1: { value: halos[1]![0]!.texture }, h2: { value: halos[2]![0]!.texture }, h3: { value: halos[3]![0]!.texture }, pixel: uniforms.pixel, size: { value: new T.Vector2() }, margin: { value: new T.Vector2() },
    total: { value: 1 }, exposure: { value: 1 }, contrast: { value: 1 }, colour: { value: 1 }, corners: { value: 0 }, halo: { value: 0 }, grain: { value: 0 }, punch: { value: 0.7 }, fade: { value: 1 }, crisp: { value: 0 }, seed: { value: 0 }, steps: { value: 255 }, shape: { value: 2.39 },
    low: { value: new T.Vector3() }, high: { value: new T.Vector3() },
  };
  const printer = paint(PRINT, last);
  const air = dryAir(), at = new T.Vector3(), base = new T.Matrix4(), side = new T.Vector3(), up = new T.Vector3();
  let W = 0, H = 0, w0 = 0, h0 = 0;

  return {
    /** The finished picture is w by h. It is drawn with a margin round it, because puddles and lamps need to know what stands just outside the frame. */
    size(w: number, h: number) {
      if (w === w0 && h === h0) return;
      const mx = Math.round(w * 0.04), my = Math.round(h * 0.05);
      w0 = w; h0 = h; W = w + 2 * mx; H = h + 2 * my;
      for (const t of [buffer, drawing, sum]) t.setSize(W, H);
      for (const t of [proof, print]) t.setSize(w, h);
      halos.forEach((pair, i) => pair.forEach((t) => t.setSize(Math.max(2, Math.ceil(W / 4 / 2 ** i)), Math.max(2, Math.ceil(H / 4 / 2 ** i)))));
      uniforms.pixel.value.set(1 / W, 1 / H); last.size.value.set(w, h); last.margin.value.set(mx, my);
    },
    /** Build every shader the scene needs before the first frame. */
    async warm(scene: T.Scene, camera: T.Camera) {
      gl.setRenderTarget(buffer);
      const left = gl.compile(scene, camera), since = performance.now();
      gl.setRenderTarget(null);
      const real = () => new Promise<void>((r) => setTimeout(r, 30));
      for (let i = 0; left.size && i < 1200; i++) {
        left.forEach((m) => { const p = (gl.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram; if (!p || p.isReady()) left.delete(m); });
        if (left.size) await real();
      }
      return { left: left.size, since };
    },
    /**
     * One film frame. `moment(k)` puts the world and the camera where they are at that
     * part of the open shutter (-0.5 to 0.5) and says how the lens stands.
     */
    expose(scene: T.Scene, camera: T.PerspectiveCamera, s: Shutter, g: Grade, moment: (k: number) => { focus: number; iris: number; dt: number; shift: number }, number: number) {
      const all = s.moments * s.points, lens = shuffled(all, 7919), soft = Math.sqrt(1 / all) * 1.35;
      gl.setRenderTarget(sum);
      gl.setClearColor(0, 0);
      gl.clear(true, false, false);
      const auto = gl.autoClear, shadows = gl.shadowMap;
      // The pen measures itself against the height of the picture, and the margin must not make it wider.
      uniforms.width.value = (g.pen * h0) / H;
      add.punch.value = last.punch.value = g.punch;
      let n = 0;
      for (let m = 0; m < s.moments; m++) {
        const { focus, iris, dt, shift } = moment((m + 0.5) / s.moments - 0.5);
        camera.updateMatrixWorld();
        leanRain(air, uniforms, camera, dt);
        camera.updateProjectionMatrix();
        const P = camera.projectionMatrix.elements;
        // The lens sees the margin as well.
        for (const i of [0, 8]) P[i]! *= w0 / W;
        for (const i of [5, 9]) P[i]! *= h0 / H;
        const px = P[8]!, py = P[9]!;
        at.setFromMatrixPosition(camera.matrixWorld);
        base.copy(camera.matrixWorld);
        side.setFromMatrixColumn(base, 0);
        up.setFromMatrixColumn(base, 1);
        for (let k = 0; k < s.points; k++, n++) {
          const [lx, ly] = all > 1 && iris > 0 ? disc(lens[n]!, all) : [0, 0], X = lx * iris, Y = ly * iris;
          // Shift the whole picture by a part of a pixel, and the camera to another spot of its lens. What lies on the sharp plane stays put.
          const jx = all > 1 ? (halton(n, 2) - 0.5) * 1.15 : 0, jy = all > 1 ? (halton(n, 3) - 0.5) * 1.15 : 0;
          P[8] = px + (2 * jx) / W - (P[0]! * X) / focus;
          P[9] = py + (2 * jy) / H - (P[5]! * Y) / focus + (shift * 2 * h0) / H;
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
          camera.matrixWorld.copy(base).setPosition(at.x + side.x * X + up.x * Y, at.y + side.y * X + up.y * Y, at.z + side.z * X + up.z * Y);
          camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
          const keep = camera.matrixWorldAutoUpdate;
          camera.matrixWorldAutoUpdate = false;
          // Shadows only change when the world does.
          shadows.autoUpdate = k === 0;
          gl.autoClear = true;
          gl.setClearColor(0, 1);
          gl.setRenderTarget(buffer);
          gl.render(scene, camera);
          uniforms.cameraWorld.value.copy(camera.matrixWorld);
          uniforms.invProjection.value.copy(camera.projectionMatrixInverse);
          uniforms.planes.value.set(camera.near, camera.far);
          gl.setRenderTarget(drawing);
          ink.render(gl);
          add.focus.value = focus;
          add.fill.value = all > 1 ? iris * P[5]! * H * 0.5 * soft : 0;
          gl.autoClear = false;
          gl.setRenderTarget(sum);
          adder.render(gl);
          gl.autoClear = true;
          camera.matrixWorldAutoUpdate = keep;
        }
        camera.updateProjectionMatrix();
        camera.matrixWorld.copy(base);
        camera.matrixWorldInverse.copy(base).invert();
      }
      shadows.autoUpdate = true;
      // Light that spills from what is brighter than paper.
      let from: T.Texture = sum.texture, fw = W, fh = H;
      halos.forEach(([a, b], i) => {
        for (const [to, scale] of [[b!, 1.4], [a!, 2.2]] as const) {
          less.picture.value = from; less.pixel.value.set(scale / fw, scale / fh); less.first.value = i === 0 && to === b ? 1 : 0; less.total.value = i === 0 && to === b ? all : 1;
          gl.setRenderTarget(to); shrink.render(gl);
          from = to.texture; fw = to.width; fh = to.height;
        }
      });
      for (const k of ["exposure", "contrast", "colour", "corners", "halo", "grain", "fade", "crisp"] as const) last[k].value = g[k];
      last.low.value.set(...g.low); last.high.value.set(...g.high);
      last.total.value = all; last.shape.value = w0 / h0; last.seed.value = (number % 997) * 0.137 + 1;
      gl.autoClear = auto;
    },
    /** The finished frame as numbers: eight bits a colour for a still, ten for the film. */
    read(ten: boolean) {
      const out = ten ? print : proof, bytes = new Uint8Array(w0 * h0 * 4);
      last.steps.value = ten ? 1023 : 255;
      gl.setRenderTarget(out);
      printer.render(gl);
      if (ten) c.readPixels(0, 0, w0, h0, c.RGBA, c.UNSIGNED_INT_2_10_10_10_REV, new Uint32Array(bytes.buffer));
      else c.readPixels(0, 0, w0, h0, c.RGBA, c.UNSIGNED_BYTE, bytes);
      gl.setRenderTarget(null);
      return bytes;
    },
    dispose() {
      for (const t of [buffer, drawing, sum, proof, print, ...halos.flat()]) t.dispose();
      for (const q of [ink, adder, shrink, printer]) { (q.material as T.Material).dispose(); q.dispose(); }
    },
  };
}
export type Stock = ReturnType<typeof filmStock>;
