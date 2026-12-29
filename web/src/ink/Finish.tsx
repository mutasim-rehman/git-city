"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { darkroom, develop, MOOD_GLSL } from "./darkroom";
import { inkUniforms, protectLines, WOOD_AIR } from "./language";

export type Quality = "low" | "medium" | "high" | "ultra";

/**
 * The inking pass. Materials have already painted every surface; this pass draws
 * the pen lines between them and sets solid ink in the hollows. Lines come from
 * depth (outlines and folds) and from the paint itself (where two colours meet),
 * so a shadow edge is never mistaken for the edge of a thing.
 */
export const FINISH = WOOD_AIR + /* glsl */ `
varying vec2 v;
uniform sampler2D sceneColor,depthMap,inkNoise;
uniform vec2 pixel,planes;
uniform mat4 invProjection,cameraWorld;
uniform vec3 inkInk,inkHaze,inkLow,inkShade;
uniform vec4 inkAir;
uniform vec2 inkFall;
uniform float width,rich,inkOn;
// The way rain moves past the eye, the way ahead square to it, and how far it has fallen.
uniform vec3 fallWay,fallAhead;
uniform vec2 fallAt;
float chance(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
// Rain: long white strokes on three sheets of glass round the eye. Snow: dots on the same sheets.
float falling(vec3 dir,float limit){
  float along=dot(dir,fallWay);vec3 p=dir-fallWay*along;float lp=max(length(p),.02);
  float turn=(atan(dot(p,cross(fallWay,fallAhead)),dot(p,fallAhead))+fallAt.x)*.15915494,px=fwidth(turn),mark=0.;
  bool snow=inkFall.y>inkFall.x;
  for(int i=0;i<3;i++){
    float k=float(i),R=snow?3.+k*k*4.+k*2.:4.+k*k*5.+k*3.,t=R/lp;
    if(limit<t)break;
    if(snow){
      float N=52.+k*46.,cell=6.2831853*R/N,h=(along*t-fallAt.y)/cell+k*7.7;
      vec2 q=vec2(turn*N,h),c=floor(q);float id=chance(vec2(mod(c.x,N),c.y+k*31.));
      vec2 at=fract(q)-.5-.62*(vec2(chance(c+k+3.),chance(c.yx+k+9.))-.5);
      float size=px*N*mix(2.3,1.2,k*.5)*(.6+.8*fract(id*13.))*max(1.,.00125/pixel.y),d=length(at);
      mark=max(mark,(1.-smoothstep(size-px*N*.6,size+px*N*.6,d))*step(id,inkFall.y*.8)*(1.-smoothstep(.12,.4,px*N))*mix(1.,.75,k*.5));
      continue;
    }
    float N=floor(mix(250.,760.,k*.5)),u=turn*N,col=mod(floor(u),N),id=chance(vec2(col,k*7.+3.)),w=px*N;
    float h=(along*t-fallAt.y)/mix(2.9,9.,k*.5)+id*37.,c=floor(h),g=fract(h),e=chance(vec2(col+c*13.,k+11.));
    float run=.16+.26*fract(e*17.),body=smoothstep(0.,.05,g)*(1.-smoothstep(run*.55,run,g));
    float half_=w*mix(.80,.50,k*.5)*(.45+.55*body)*max(1.,.00125/pixel.y);
    mark=max(mark,(1.-smoothstep(half_-w*.5,half_+w*.5,abs(fract(u)-.5+(id-.5)*.5)))*step(.02,body)*step(e,inkFall.x*mix(.60,.74,k*.5))*(1.-smoothstep(.16,.42,w))*mix(.95,.50,k*.5));
  }
  return mark;
}
// One over the distance is straight across any flat surface, so only real edges bend it.
float inv(vec2 p){return (1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y))/planes.x;}
vec2 code(float a){float w=floor(a*.5);return vec2(w,a-2.*w);}
void main(){
  vec4 at=texture2D(sceneColor,v);
  vec3 c=min(at.rgb,vec3(8.));
  float here=inv(v),depth=1./here;
  float far=step(planes.y*.96,depth);
  vec3 ray=(invProjection*vec4(v*2.-1.,1.,1.)).xyz;
  vec3 eye=cameraWorld[3].xyz,world=eye+mat3(cameraWorld)*ray*depth;
  vec2 mine=code(at.a);
  float wetGround=step(3.5,mine.x)*(1.-far);

  // Wet ground mirrors the street in broken upright strokes. Open water always does.
  float still=step(7.5,mine.x);
  float damp=rich>.9&&world.y>-1.&&world.y<1.6?inkAir.x:0.;
  // Wet-ground mirrors and hollow ink only run on ultra (rich≈1); medium/high keep outlines.
  if(rich>.9&&wetGround>.5&&max(inkAir.y,damp)+still>.02&&depth<mix(130.,420.,still)&&eye.y>.25){
    // Puddles after rain; on a clear night only the patches where water was thrown.
    if(damp>.02)damp*=.66*smoothstep(.535,.585,texture2D(inkNoise,world.xz*.021).a+(texture2D(inkNoise,world.xz*.19).a-.54)*.16);
    // The shift is cut into steps, so the picture breaks into strokes and never into grain.
    float n1=texture2D(inkNoise,world.xz*.37).a-.54,n2=texture2D(inkNoise,world.xz*.093+.31).a-.54;
    float calm=smoothstep(14.,46.,depth);
    vec4 ripple=vec4(floor(mix(n1*1.5+n2,n2*1.7,calm)*8.+.5)*mix(.24,.16,calm),n2*1.6,0.,0.);
    float broken=mix(mix(.42,1.,smoothstep(.455,.475,texture2D(inkNoise,world.xz*.61+.17).a)),mix(.62,1.,smoothstep(.45,.49,texture2D(inkNoise,world.xz*.13+.17).a)),calm);
    if(still>.5){
      // The same ripples the water itself is drawn with, so reflections break into its bars.
      float low=max(.02,(eye.y-world.y)/max(1.,length(world-eye))),o=log2(max(length(world-eye),16.)/clamp(sqrt(low*2.2),.20,1.)),f=floor(o),k=smoothstep(.2,.8,o-f),s=3.6*exp2(-f);
      vec2 q1=world.xz+vec2(inkAir.z*.55,inkAir.z*.30),q2=world.zx+vec2(-inkAir.z*.42,inkAir.z*.36);
      float a=mix(textureLod(inkNoise,q1*s,0.).a,textureLod(inkNoise,q1*s*.5,0.).a,k)-.54,b=mix(textureLod(inkNoise,q2*s,0.).a,textureLod(inkNoise,q2*s*.5,0.).a,k)-.54;
      ripple=vec4(a*2.4,(a+b)*3.4,0.,0.);
    }
    float pool=smoothstep(.36,.62,texture2D(inkNoise,world.xz*.027).a);
    vec3 up=vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y),R=reflect(ray,up);
    vec2 lens=.5/vec2(invProjection[0].x,invProjection[1].y);
    float t=.26;
    for(int i=0;i<14;i++){
      vec3 p=depth*ray+t*R;
      vec2 uv=.5+lens*(p.xy/max(.001,-p.z)-invProjection[3].xy)+ripple.rg*vec2(.013,.006);
      if(uv.y>.995||uv.x<.005||uv.x>.995)break;
      float behind=-p.z-1./inv(uv);
      if(behind>0.&&behind<.32*t+.44){
        float seen=(1.-smoothstep(.80,.99,uv.y))*mix(1.,smoothstep(0.,.07,min(uv.x,1.-uv.x)),still)*(1.-smoothstep(mix(70.,220.,still),mix(130.,420.,still),depth));
        vec3 r=min(texture2D(sceneColor,uv).rgb,vec3(1.6));
        float most=max(r.r,max(r.g,r.b));
        // Bright things run down wet ground in long streaks.
        if(still<.5)for(int j=1;j<6;j++){
          vec3 r2=min(texture2D(sceneColor,uv+vec2(0.,float(j)*.019)).rgb,vec3(1.6));
          float m2=max(r2.r,max(r2.g,r2.b))*(1.-.11*float(j));
          if(m2>.42&&m2>most){r=r2*(1.-.11*float(j));most=m2;}
        }
        float glow=smoothstep(.40,.9,most)*max(inkAir.x,inkOn);
        c=mix(c,mix(r*.86,mix(r*vec3(.40,.55,.62)+c*.16,r*.92,glow),still),seen*mix(max(inkAir.y*(.34+.52*pool),damp)*broken,.80,still));
        break;
      }
      t=t*1.52+.26;
    }
  }

  // Two rings of samples: a fine one for folds, a wide one for outlines.
  float w=clamp(.00105/pixel.y,.8,2.4)*width*mix(1.,.72,smoothstep(12.,170.,depth));
  vec2 a=vec2(pixel.x*w,0.),b=vec2(0.,pixel.y*w),e=pixel*w*1.28,f=vec2(e.x,-e.y);
  float l=inv(v-a),r=inv(v+a),u=inv(v+b),d=inv(v-b),p=inv(v-e),q=inv(v+e),m=inv(v-f),n=inv(v+f);
  float top=max(here,max(max(max(l,r),max(u,d)),max(max(p,q),max(m,n))));
  float bend=max(abs(l+r-2.*here),abs(u+d-2.*here))/top;
  float wide=max(abs(p+q-2.*here),abs(m+n-2.*here))/top;
  float close=1./top;
  vec4 A=vec4(texture2D(sceneColor,v-a).a,texture2D(sceneColor,v+a).a,texture2D(sceneColor,v+b).a,texture2D(sceneColor,v-b).a);
  vec2 cl=code(A.x),cr=code(A.y),cu=code(A.z),cd=code(A.w);
  float take=max(max(mod(mine.x,4.),max(mod(cl.x,4.),mod(cr.x,4.))),max(mod(cu.x,4.),mod(cd.x,4.)));
  float both=min(min(mine.x,min(cl.x,cr.x)),min(cu.x,cd.x));

  // The pen presses harder in some places than others.
  float press=texture2D(inkNoise,(world.xz+world.y*vec2(.7,.4))*.09).a;
  float outline=smoothstep(.012,.050,max(bend,wide));
  float fold=smoothstep(.0012,.0030,bend)*(1.-smoothstep(38.,190.,close))*mix(.45,.85,press);
  float seam=smoothstep(.045,.12,max(abs(cl.y-cr.y),abs(cu.y-cd.y)))*step(.5,both)*(1.-smoothstep(45.,230.,close))*.62;
  float line=max(outline*mix(.80,1.,press),max(fold,seam));
  line*=clamp(.38*take-.02,0.,1.)*(1.-smoothstep(900.,4200.,close)*.75);

  // Hollows. Pairs of samples a fixed size in the world, so ink stays put as you move.
  float hollow=0.;
  if(far<.5&&rich>.9){
    float reach=.00116*900.*pixel.y;
    vec2 dir=vec2(.94,.342);
    for(int i=0;i<4;i++){
      float R=.16+.26*float(i)*(1.+.22*float(i));
      float px=clamp(R/(depth*reach),1.5,46.);
      float size=px*depth*reach;
      vec2 o=dir*px*pixel;
      float i1=inv(v+o),i2=inv(v-o);
      float dip=((i1+i2)*.5-here)*depth*depth/size;
      float cap=max(i1,i2);
      hollow+=smoothstep(.10,.75,dip)*(1.-smoothstep(1.4,3.6,(1./here-1./cap)/size));
      dir=mat2(.6,.8,-.8,.6)*dir;
    }
    hollow*=.25*(1.-smoothstep(70.,260.,depth))*step(.5,mine.x);
    c*=mix(vec3(1.),inkShade*.9+.12,hollow*.62);
    c=mix(c,inkInk,smoothstep(.55,.92,hollow)*.72);
  }

  vec3 pen=mix(inkInk,mix(inkHaze*.55,inkLow*.6,.25),smoothstep(70.,1500.,close)*.86);
  if(inkWood.x>.003)pen=mix(pen,inkWoodAir(world-eye)*.62,inkWood.x*inkWoodVeil(close)*1.05);
  if(inkMist.x>.003){float veil=inkMist.x*inkMistVeil(eye,world,close);pen=mix(pen,mix(inkHaze,inkLow,.35)*.86,veil*.85);line*=1.-.62*veil;}
  c=mix(c,pen,line);

  if(max(inkFall.x,inkFall.y)>.01){
    vec3 white=mix(vec3(.62,.73,.88),vec3(.90,.94,1.),step(inkFall.x,inkFall.y))*(1.-.42*inkAir.x);
    float reach=length(ray);
    c=mix(c,white,falling(mat3(cameraWorld)*ray/reach,far>.5?1e5:depth*reach)*mix(.66,.92,step(inkFall.x,inkFall.y)));
  }

  c=clamp(c,0.,1.);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));
  gl_FragColor=vec4(c,1.);
}`;

// Smooths stepped edges along their length and fits the picture to the screen.
const FIT = MOOD_GLSL + /* glsl */ `
varying vec2 v;uniform sampler2D picture;uniform vec2 pixel;
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
  vec3 c=texture2D(picture,v).rgb;
  vec3 nw=texture2D(picture,v+pixel*vec2(-.5,.5)).rgb,ne=texture2D(picture,v+pixel*.5).rgb;
  vec3 sw=texture2D(picture,v-pixel*.5).rgb,se=texture2D(picture,v+pixel*vec2(.5,-.5)).rgb;
  float a=luma(nw),b=luma(ne),d=luma(sw),e=luma(se),m=luma(c);
  float low=min(m,min(min(a,b),min(d,e))),high=max(m,max(max(a,b),max(d,e)));
  vec2 along=vec2((d+e)-(a+b),(a+d)-(b+e));
  along/=min(abs(along.x),abs(along.y))+max((a+b+d+e)*.03125,.0078);
  along=clamp(along,-6.,6.)*pixel;
  vec3 near=.5*(texture2D(picture,v-along*.1667).rgb+texture2D(picture,v+along*.1667).rgb);
  vec3 wide=near*.5+.25*(texture2D(picture,v-along*.5).rgb+texture2D(picture,v+along*.5).rgb);
  float w=luma(wide);
  vec3 smoothed=w<low||w>high?near:wide;
  float edge=smoothstep(.05,.18,high-low);
  vec3 crisp=c+(c-.25*(nw+ne+sw+se))*.30;
  gl_FragColor=vec4(printed(clamp(mix(crisp,smoothed,edge*.9),0.,1.),picture,v,pixel),1.);
}`;
const FLAT = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";

/** What has to be remembered between two pictures to draw the rain. */
export const dryAir = () => ({ eye: new T.Vector3(), drift: new T.Vector3(), way: new T.Vector3(), side: new T.Vector3(), run: 0 });
/** Rain leans towards you as you drive, because you run into it. */
export function leanRain(f: ReturnType<typeof dryAir>, u: { fallWay: { value: T.Vector3 }; fallAhead: { value: T.Vector3 }; fallAt: { value: T.Vector2 } }, cam: T.Camera, dt: number) {
  const { x: rain, y: snow } = inkUniforms.inkFall.value;
  if (rain + snow <= 0.01) return;
  const step = Math.max(dt, 1 / 240), white = snow > rain;
  f.way.setFromMatrixPosition(cam.matrixWorld).sub(f.eye).divideScalar(step);
  f.eye.setFromMatrixPosition(cam.matrixWorld);
  // A jump is a cut to another place, not a movement.
  if (f.way.lengthSq() < 160 ** 2) f.drift.lerp(f.way, 1 - Math.exp(-dt * 4));
  const way = u.fallWay.value.set(white ? 1.1 : 11, white ? -4.2 : -44, white ? 0.7 : 9).addScaledVector(f.drift, white ? -0.35 : -0.6);
  f.run = (f.run + way.length() * Math.min(dt, 0.1)) % 5000;
  way.normalize();
  const ahead = u.fallAhead.value.set(0, 0, -1).transformDirection(cam.matrixWorld);
  ahead.addScaledVector(way, -ahead.dot(way));
  if (ahead.lengthSq() < 1e-4) ahead.set(1, 0, 0).addScaledVector(way, -way.x);
  ahead.normalize();
  // Angles are counted from a fixed direction in the world, so turning your head leaves the rain where it is.
  f.side.set(1, 0, 0).addScaledVector(way, -way.x).normalize();
  const along = ahead.dot(f.side);
  u.fallAt.value.set(Math.atan2(ahead.dot(f.side.crossVectors(way, f.side)), along), f.run);
}

type Live = Window & { __sharp?: boolean; __view?: number[]; __scene?: T.Scene; __camera?: T.Camera; __finish?: string; __width?: number };

/**
 * `ready` tells it that the world is in place. The first picture waits until every
 * shader has been built. The browser builds them side by side while a loading page
 * is up, which is several times faster than one after another on first sight.
 * Low draws without shadows, so going to Low or back changes every shader. They are
 * then built the same way, while the last picture stays up.
 * `onDrawn` is called with the first picture after each of these waits.
 */
export function Finish({ tier, onView, onDrawn, ready = true }: { tier: Quality; onView?: () => void; onDrawn?: () => void; ready?: boolean }) {
  const gl = useThree((s) => s.gl);
  const warm = useRef<{ step: "cold" | "busy" | "done"; since: number; left: Set<T.Material>; plain: boolean; rest: number }>({ step: "cold", since: 0, left: new Set(), plain: false, rest: 0 });
  const budget = useRef({ age: 0, average: 16, scale: 1, before: 0, rest: 0 });
  const fall = useRef(dryAir());
  const sized = useRef({ w: 0, h: 0 });
  const pass = useMemo(() => {
    const buffer = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      samples: tier === "ultra" || tier === "high" ? 2 : 0,
    });
    const stage = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const uniforms = {
      ...inkUniforms,
      sceneColor: { value: buffer.texture },
      depthMap: { value: buffer.depthTexture },
      pixel: { value: new T.Vector2() },
      planes: { value: new T.Vector2() },
      invProjection: { value: new T.Matrix4() },
      cameraWorld: { value: new T.Matrix4() },
      width: { value: 1 },
      fallWay: { value: new T.Vector3(0, -1, 0) },
      fallAhead: { value: new T.Vector3(0, 0, -1) },
      fallAt: { value: new T.Vector2() },
      // 0 = low (no rich ink), 0.5 = medium/high outlines, 1 = ultra wet/hollow
      rich: { value: tier === "ultra" ? 1 : tier === "low" ? 0 : 0.5 },
    };
    const ink = new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: FLAT, fragmentShader: FINISH });
    const fit = new T.ShaderMaterial({ uniforms: { picture: { value: stage.texture }, pixel: uniforms.pixel, mood: { value: 0 }, cell: { value: 5 } }, depthTest: false, depthWrite: false, vertexShader: FLAT, fragmentShader: FIT });
    return { buffer, stage, uniforms, ink, fit, inkQuad: new FullScreenQuad(ink), fitQuad: new FullScreenQuad(fit) };
  }, [tier]);
  useEffect(() => {
    protectLines(gl.getContext());
    // A flat colour is read from one corner of each triangle. Windows only does that without help for the
    // first corner. Asking for it halves the time the graphics card needs for the whole city.
    const corner = gl.getContext().getExtension("WEBGL_provoking_vertex");
    corner?.provokingVertexWEBGL(corner.FIRST_VERTEX_CONVENTION_WEBGL);
    // Asking for errors makes the browser wait for each shader. Test builds still ask.
    if (process.env.NEXT_PUBLIC_RENDER_TEST !== "1" && process.env.NODE_ENV === "production") gl.debug.checkShaderErrors = false;
    sized.current.w = sized.current.h = 0;
    return () => {
      pass.buffer.dispose();
      pass.stage.dispose();
      pass.ink.dispose();
      pass.fit.dispose();
      pass.inkQuad.dispose();
      pass.fitQuad.dispose();
    };
  }, [pass, gl]);
  useFrame(({ gl, scene, camera }, dt) => {
    const { buffer, stage, uniforms: u, inkQuad, fitQuad } = pass,
      cam = camera as T.PerspectiveCamera,
      b = budget.current;
    b.average += 0.045 * (Math.min(dt * 1000, 65) - b.average);
    b.age += dt;
    if (b.age > 3) {
      // A smaller picture only helps when the picture is the slow part. Take the cut back if it bought nothing.
      if (b.before) {
        if (b.average > b.before * 0.93) {
          b.scale = Math.min(1, b.scale + 0.1);
          b.rest = 8;
        }
        b.before = 0;
      } else if (b.average > 25 && b.scale > 0.73 && --b.rest < 0) {
        b.before = b.average;
        b.scale = Math.max(0.72, b.scale - 0.1);
      } else if (b.average < 17.5) b.scale = Math.min(1, b.scale + 0.1);
      b.age = 0;
    }
    // Test pictures are always taken at full size.
    if (process.env.NEXT_PUBLIC_RENDER_TEST === "1" && (window as Live).__sharp) b.scale = 1;
    const w = Math.round(gl.domElement.width * b.scale),
      h = Math.round(gl.domElement.height * b.scale);
    const start = warm.current, plain = tier === "low";
    if (start.step === "done" && start.plain !== plain) {
      start.step = "cold";
      // Two pictures of patience, so the page can say what is going on.
      start.rest = 2;
    }
    if (start.step !== "done") {
      if (start.step === "cold" && ready && start.rest-- <= 0) {
        start.step = "busy";
        start.plain = plain;
        start.since = performance.now();
        // A shader depends on where it draws, so the picture buffer is chosen first.
        gl.setRenderTarget(buffer);
        start.left = gl.compile(scene, camera);
        gl.setRenderTarget(null);
      }
      if (start.step !== "busy") return;
      // Asked once a frame. three's own compileAsync never comes back when a material is thrown away while it waits,
      // because it still asks for the shader of that material.
      start.left.forEach((m) => {
        const shader = (gl.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram;
        if (!shader || shader.isReady()) start.left.delete(m);
      });
      if (start.left.size && performance.now() - start.since < 40000) return;
      start.left.clear();
      start.step = "done";
      onDrawn?.();
    }
    camera.updateMatrixWorld();
    if (process.env.NEXT_PUBLIC_RENDER_TEST === "1") {
      const live = window as Live;
      live.__scene = scene;
      live.__camera = camera;
      if (live.__width) u.width.value = live.__width;
      // Test builds can swap this shader and hang the camera anywhere.
      if (live.__finish && live.__finish !== pass.ink.fragmentShader) {
        pass.ink.fragmentShader = live.__finish;
        pass.ink.needsUpdate = true;
      }
      if (live.__view) {
        const [x, y, z, lx, ly, lz] = live.__view as [number, number, number, number, number, number];
        camera.position.set(x, y, z);
        camera.lookAt(lx, ly, lz);
        onView?.();
        camera.updateMatrixWorld();
      }
    }
    u.cameraWorld.value.copy(cam.matrixWorld);
    u.planes.value.set(cam.near, cam.far);
    leanRain(fall.current, u, cam, dt);
    const draw = (w: number, h: number, out: T.WebGLRenderTarget | null) => {
      if (sized.current.w !== w || sized.current.h !== h) {
        buffer.setSize(w, h);
        stage.setSize(w, h);
        sized.current.w = w;
        sized.current.h = h;
      }
      u.invProjection.value.copy(cam.projectionMatrixInverse);
      u.pixel.value.set(1 / w, 1 / h);
      pass.fit.uniforms.mood.value = darkroom.mood;
      pass.fit.uniforms.cell.value = (h * (out ? 1 : darkroom.share)) / 210;
      gl.setRenderTarget(buffer);
      gl.render(scene, camera);
      gl.setRenderTarget(stage);
      inkQuad.render(gl);
      gl.setRenderTarget(out);
      fitQuad.render(gl);
    };
    // A photo is taken first, off the screen. The screen then gets its usual picture in the same frame.
    const job = darkroom.job;
    if (job) {
      darkroom.job = null;
      develop(gl, job, cam, draw);
    }
    draw(w, h, null);
  }, 1);
  return null;
}
