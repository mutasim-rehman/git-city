import { EXPOSURE } from "@/lib/city/artDirection";
import { eyeLine, grain, wet } from "./Surfaces";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// A single linear-light resolve. Paired depth samples cancel planar slopes.
export type Quality = "low" | "medium" | "high" | "ultra";

// The illustrated finish: paint-like tones, open cool shadows and fine coloured
// lines. On by default. Add ?look=plain to compare with the unfinished image.
export function requestedLook() {
  if (typeof window === "undefined") return 1;
  return new URLSearchParams(window.location.search).get("look") === "plain" ? 0 : 1;
}
export function Print({
  tier,
  night,
  suppressWetTrace = false,
}: {
  tier: Quality;
  night: boolean;
  suppressWetTrace?: boolean;
}) {
  const requested = useMemo(() => requestedLook(), []);
  const budget = useRef({ age: 0, average: 16, scale: 1 });
  const pass = useMemo(() => {
    const buffer = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      samples: tier === "ultra" ? 4 : tier === "high" ? 2 : 0,
    });
    const uniforms = {
      sceneColor: { value: buffer.texture },
      depthMap: { value: buffer.depthTexture },
      pixel: { value: new T.Vector2() },
      planes: { value: new T.Vector2() },
      dark: { value: 0 },
      wet,
      grain,
      invProjection: { value: new T.Matrix4() },
      cameraWorld: { value: new T.Matrix4() },
      haze: { value: new T.Color() },
      suppressWet: { value: 0 },
      look: { value: 1 },
    };
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D sceneColor,depthMap;uniform vec2 pixel,planes;uniform float dark;
 uniform sampler2D grain;
 uniform float wet;
 uniform mat4 invProjection,cameraWorld;
 uniform vec3 haze;
 uniform float suppressWet;
 float z(vec2 p){return planes.x/(1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y));}
 // Clamp highlights: one over-range pixel in a blur turns the whole blur black.
 vec3 take(vec2 p){return min(texture2D(sceneColor,p).rgb,vec3(24.));}
 float occlude(float d,float range){return smoothstep(.035,.48,d/range)*(1.-smoothstep(1.,3.5,abs(d)/range));}
 uniform float look;
 // Inverse depth is flat across any plane, so only real edges and creases respond.
 float edgeAt(vec2 p,float w){
   vec2 dx=vec2(pixel.x*w,0.),dy=vec2(0.,pixel.y*w);
   float c=1./z(p),l=1./z(p-dx),r=1./z(p+dx),u=1./z(p+dy),d=1./z(p-dy);
   return (abs(l+r-2.*c)+abs(u+d-2.*c))/max(c,max(max(l,r),max(u,d)));
 }
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 // Soft shoulder, half by brightness and half by channel, so strong colours
 // stay rich instead of turning white.
 vec3 expose(vec3 c){
   c*=${EXPOSURE.toFixed(3)};
   float L=luma(c);
   vec3 byLight=c*((1.+L/9.)/(1.+L)),byChannel=c*(1.+c/9.)/(1.+c);
   return mix(byLight,byChannel,.55);
 }
 // Display-space finish. The line takes the colour it sits on, never black.
 vec3 finish(vec3 col,float depth,float eyeHeight){
   col=mix(col,col*col*(3.-2.*col),.32);
   float L=dot(col,vec3(.299,.587,.114));
   col=max(mix(vec3(L),col,1.20),0.);
   // Darks stop at a soft violet, so nothing on screen is ever black.
   col=mix(vec3(.034,.028,.066),vec3(1.),col);
   float reach=mix(210.,1700.,smoothstep(40.,420.,eyeHeight));
   // Materials mark how much ink they take: grass a little, water none.
   float ink=min(texture2D(sceneColor,v).a,min(min(texture2D(sceneColor,v+vec2(pixel.x,0.)).a,texture2D(sceneColor,v-vec2(pixel.x,0.)).a),min(texture2D(sceneColor,v+vec2(0.,pixel.y)).a,texture2D(sceneColor,v-vec2(0.,pixel.y)).a)));
   float line=smoothstep(.012,.075,edgeAt(v,mix(1.15,.8,smoothstep(20.,140.,depth))));
   line*=(1.-smoothstep(reach*.2,reach,depth))*.62*clamp(ink,0.,1.);
   vec3 tone=col*vec3(.36,.33,.42)+vec3(.030,.022,.052);
   return clamp(mix(col,tone,line),0.,1.);
 }
 void main(){
 vec3 c=take(v), glow=vec3(0.);
 vec3 raw=c,wash=c;
 float depth=z(v),ao=0.;
 vec3 ray=(invProjection*vec4(v*2.-1.,1.,1.)).xyz;
 vec3 dirWorld=mat3(cameraWorld)*ray;
 vec3 eye=cameraWorld[3].xyz;
 vec3 world=eye+dirWorld*depth;
 // Intersect the reflected ray with visible depth on nearly level road decks.
 // A miss leaves the prefiltered environment intact.
 if(suppressWet<.5 && wet>.015 && abs(texture2D(sceneColor,v).a-.92)<.03 && depth<112. && eye.y>.25){
   vec4 ripple=texture2D(grain,world.xz*.24)-.5;
   float puddle=smoothstep(.34,.65,texture2D(grain,world.xz*.027).a);
   vec3 N=vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y);
   vec3 R=reflect(ray,N);
   vec2 scale=.5/vec2(invProjection[0].x,invProjection[1].y);
   float t=.26;
   for(int i=0;i<12;i++){
     vec3 test=depth*ray+t*R;
     vec2 uv=.5+scale*test.xy/max(.001,-test.z)+ripple.rg*.009;
     if(uv.y>.995||uv.x<.005||uv.x>.995)break;
     float behind=-test.z-z(uv);
     if(behind>0. && behind<.32*t+.44){
       float f=(1.-smoothstep(.79,.99,uv.y))*(1.-smoothstep(65.,112.,depth));
       vec3 reflection=texture2D(sceneColor,uv).rgb;
       c=mix(c,min(reflection,vec3(2.))*.76,wet*f*(.12+.48*puddle));
       break;
     }
     t=t*1.52+.26;
   }
 }
 vec2 dir=vec2(.993,.118);
 for(int i=0;i<6;i++){
 float r=(1.5+float(i)*2.11)*clamp(.00125/pixel.y,.75,1.7);
 vec2 off=dir*r*pixel;
 float a=depth-z(v+off),b=depth-z(v-off),range=clamp(depth*r*pixel.y,.021,.72);
 ao+=max(0.,occlude(a,range)+occlude(b,range)-occlude(abs(a-b)*.5,range)*.6);
 vec3 q=take(v+off);
 if(look>.5&&i<4){
   // Of each opposite pair keep the closer colour: flat paint, crisp edges.
   vec3 o=take(v-off),dq=q-raw,dp=o-raw;
   wash+=dot(dq,dq)<dot(dp,dp)?q:o;
 }
 glow+=min(q,vec3(1.7))*smoothstep(1.06,2.12,max(q.r,max(q.g,q.b)));
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 }
 // Luma-aware subpixel edge blend on the single-sample tier.
 vec3 nearC=(take(v+vec2(pixel.x,0.))+take(v-vec2(pixel.x,0.))+take(v+vec2(0.,pixel.y))+take(v-vec2(0.,pixel.y)))*.25;
 c=mix(c,nearC,smoothstep(.045,.45,length(c-nearC))*.22);
 float land=1.-step(planes.y*.98,depth);
 float shade=min(ao*.175,.48)*(1.-smoothstep(65.,210.,depth));
 if(look>.5&&land>.5){
   c+=(wash*.2-raw)*.6*(1.-smoothstep(120.,420.,depth))*(1.-.7*wet);
   c*=exp(-shade*vec3(1.05,.95,.72));
   // Shadows open up towards blue; sunlit areas lean to cream.
   float L=luma(c),low=1.-smoothstep(.015,.26,L);
   c=mix(c,c*vec3(1.05,1.05,1.16)+vec3(.011,.010,.021),low*(1.-.5*dark));
   c*=mix(vec3(1.),vec3(1.035,1.01,.955),smoothstep(.25,.95,L)*(1.-dark));
 } else c*=exp(-shade*land);
 c+=glow*(.006+.028*dark);
 float veil=(1.-exp(-depth*(.00032+.00042*wet)))*exp(-max(0.,world.y)*.0042);
 veil*=mix(1.,.18,smoothstep(35.,320.,eye.y));
 c=mix(c,haze,veil*(.62-.18*dark)*(1.-step(planes.y*.995,depth)));
 c*=mix(vec3(1.),mix(vec3(1.03,1.02,1.01),vec3(1.10,1.13,1.20),dark),land);
 c*=1.-.10*dot(v-.5,v-.5);
 gl_FragColor=vec4(c,1.);
 if(look>.5){
   // Stay within 0 to 1: the contrast curve in finish() turns negative above it.
   vec3 p=clamp(expose(c),0.,1.);
   p=mix(p*12.92,1.055*pow(p,vec3(1./2.4))-.055,step(vec3(.0031308),p));
   if(depth<planes.y*.98) p=finish(p,depth,eye.y);
   gl_FragColor=vec4(p,1.);
   return;
 }
 #include <tonemapping_fragment>
 gl_FragColor.rgb+=vec3(.003,.005,.011)*(1.-smoothstep(0.,.18,gl_FragColor.g));
 #include <colorspace_fragment>
 }`,
    });
    // Finish the picture at the size it was drawn, then smooth stepped edges and fit
    // it to the screen. Finishing at screen size gave stepped lines and stripes.
    const stage = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const enlarge = new T.ShaderMaterial({
      uniforms: { picture: { value: stage.texture }, pixel: uniforms.pixel },
      depthTest: false,
      depthWrite: false,
      vertexShader: material.vertexShader,
      fragmentShader: `varying vec2 v;uniform sampler2D picture;uniform vec2 pixel;
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 void main(){
 vec3 c=texture2D(picture,v).rgb;
 vec3 nw=texture2D(picture,v+pixel*vec2(-.5,.5)).rgb,ne=texture2D(picture,v+pixel*.5).rgb;
 vec3 sw=texture2D(picture,v-pixel*.5).rgb,se=texture2D(picture,v+pixel*vec2(.5,-.5)).rgb;
 float a=luma(nw),b=luma(ne),d=luma(sw),e=luma(se),m=luma(c);
 float low=min(m,min(min(a,b),min(d,e))),high=max(m,max(max(a,b),max(d,e)));
 // Blend along the edge, never across it.
 vec2 along=vec2((d+e)-(a+b),(a+d)-(b+e));
 along/=min(abs(along.x),abs(along.y))+max((a+b+d+e)*.03125,.0078);
 along=clamp(along,-6.,6.)*pixel;
 vec3 near=.5*(texture2D(picture,v-along*.1667).rgb+texture2D(picture,v+along*.1667).rgb);
 vec3 wide=near*.5+.25*(texture2D(picture,v-along*.5).rgb+texture2D(picture,v+along*.5).rgb);
 float w=luma(wide);
 vec3 smoothed=w<low||w>high?near:wide;
 float edge=smoothstep(.045,.16,high-low);
 vec3 crisp=c+(c-.25*(nw+ne+sw+se))*.45;
 gl_FragColor=vec4(clamp(mix(crisp,smoothed,edge),0.,1.),1.);
 }`,
    });
    return {
      buffer,
      stage,
      material,
      enlarge,
      uniforms,
      quad: new FullScreenQuad(material),
      enlargeQuad: new FullScreenQuad(enlarge),
    };
  }, [tier]);
  useEffect(
    () => () => {
      pass.buffer.dispose();
      pass.stage.dispose();
      pass.material.dispose();
      pass.enlarge.dispose();
      pass.quad.dispose();
      pass.enlargeQuad.dispose();
    },
    [pass],
  );
  useFrame(({ gl, scene, camera }, dt) => {
    const { buffer, stage, uniforms: u, quad, enlargeQuad } = pass;
    const cam = camera as T.PerspectiveCamera;
    const b = budget.current;
    b.average += 0.045 * (Math.min(dt * 1000, 65) - b.average);
    b.age += dt;
    if (b.age > 3) {
      if (b.average > 24) b.scale = Math.max(0.72, b.scale - 0.1);
      else if (b.average < 16.9) b.scale = Math.min(1, b.scale + 0.1);
      b.age = 0;
    }
    const width = Math.round(gl.domElement.width * b.scale),
      height = Math.round(gl.domElement.height * b.scale);
    buffer.setSize(width, height);
    camera.updateMatrixWorld();
    u.invProjection.value.copy(cam.projectionMatrixInverse);
    u.cameraWorld.value.copy(cam.matrixWorld);
    if (scene.fog) u.haze.value.copy(scene.fog.color);
    u.pixel.value.set(1 / width, 1 / height);
    u.planes.value.set(cam.near, cam.far);
    Object.assign(u.dark, { value: night ? 1 : 0 });
    // The older ink preview draws its own lines.
    Object.assign(u.look, { value: suppressWetTrace ? 0 : requested });
    Object.assign(u.suppressWet, { value: suppressWetTrace ? 1 : 0 });
    // Test builds can switch looks live, so the same frame can be compared.
    if (process.env.NEXT_PUBLIC_RENDER_TEST === "1") {
      const override = (window as Window & { __look?: number }).__look;
      Object.assign(window, { __scene: scene, __camera: camera });
      if (override !== undefined) Object.assign(u.look, { value: override });
      // Test builds can also hang the camera anywhere: [x, y, z, lookX, lookY, lookZ].
      const view = (window as Window & { __view?: number[] }).__view;
      if (view) {
        camera.position.set(view[0], view[1], view[2]);
        camera.lookAt(view[3], view[4], view[5]);
        eyeLine.value = 0;
        camera.updateMatrixWorld();
        u.cameraWorld.value.copy(cam.matrixWorld);
      }
    }
    gl.setRenderTarget(buffer);
    gl.render(scene, camera);
    const staged = u.look.value > 0;
    if (staged) {
      stage.setSize(width, height);
      gl.setRenderTarget(stage);
      quad.render(gl);
    }
    gl.setRenderTarget(null);
    (staged ? enlargeQuad : quad).render(gl);
  }, 1);
  return null;
}
