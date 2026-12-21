import { daylight, grain, wet, windStrength } from "./Surfaces";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// A single linear-light resolve. Paired depth samples cancel planar slopes.
export type Quality = "low" | "medium" | "high" | "ultra";
export function Print({ tier }: { tier: Quality }) {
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
      daylight,
      windStrength,
      wet,
      grain,
      invProjection: { value: new T.Matrix4() },
      cameraWorld: { value: new T.Matrix4() },
      haze: { value: new T.Color() },
    };
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D sceneColor,depthMap;uniform vec2 pixel,planes;uniform float daylight,windStrength;
 uniform sampler2D grain;
 uniform float wet;
 uniform mat4 invProjection,cameraWorld;
 uniform vec3 haze;
 float z(vec2 p){return planes.x/(1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y));}
 float occlude(float d,float range){return smoothstep(.035,.48,d/range)*(1.-smoothstep(1.,3.5,abs(d)/range));}
 void main(){
 vec3 c=texture2D(sceneColor,v).rgb, glow=vec3(0.);
 float depth=z(v),ao=0.,dark=1.-daylight;
 vec3 ray=(invProjection*vec4(v*2.-1.,1.,1.)).xyz;
 vec3 dirWorld=mat3(cameraWorld)*ray;
 vec3 eye=cameraWorld[3].xyz;
 vec3 world=eye+dirWorld*depth;
 // Intersect the reflected ray with visible depth on nearly level road decks.
 // A miss leaves the prefiltered environment intact.
 if(wet>.015 && abs(world.y-.072)<.055 && depth<112. && eye.y>.25){
   vec4 ripple=texture2D(grain,world.xz*.24)-.5;
   float puddle=smoothstep(.34,.65,texture2D(grain,world.xz*.027).a);
   vec3 N=vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y);
   vec3 R=reflect(ray,N);
   vec2 scale=.5/vec2(invProjection[0].x,invProjection[1].y);
   // Lower tiers cover a comparable distance with wider steps.
   float t=${tier === "medium" ? ".38" : ".26"};
   for(int i=0;i<${tier === "medium" ? 8 : 12};i++){
     vec3 test=depth*ray+t*R;
     vec2 uv=.5+scale*test.xy/max(.001,-test.z)+ripple.rg*.009;
     if(uv.y>.995||uv.y<.005||uv.x<.005||uv.x>.995)break;
     float behind=-test.z-z(uv);
     if(behind>0. && behind<.32*t+.44){
       float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
       float f=smoothstep(.005,.092,border)*(1.-smoothstep(65.,112.,depth));
       vec3 reflection=texture2D(sceneColor,uv).rgb;
       c=mix(c,min(reflection,vec3(2.))*.76,wet*f*(.12+.48*puddle));
       break;
     }
     t=${tier === "medium" ? "t*1.84+.38" : "t*1.52+.26"};
   }
 }
 // Spend the contact and highlight taps on nearby geometry only.
 if(depth<230.){
 vec2 dir=vec2(.993,.118);
 for(int i=0;i<6;i++){
 float r=(1.5+float(i)*2.11)*clamp(.00125/pixel.y,.75,1.7);
 vec2 off=dir*r*pixel;
 float a=depth-z(v+off),b=depth-z(v-off),range=clamp(depth*r*pixel.y,.021,.72);
 ao+=max(0.,occlude(a,range)+occlude(b,range)-occlude(abs(a-b)*.5,range)*.6);
 vec3 q=texture2D(sceneColor,v+off).rgb;
 glow+=min(q,vec3(1.7))*smoothstep(1.06,2.12,max(q.r,max(q.g,q.b)));
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 }
 // Luma-aware subpixel edge blend on the single-sample tier.
 vec3 nearC=(texture2D(sceneColor,v+vec2(pixel.x,0)).rgb+texture2D(sceneColor,v-vec2(pixel.x,0)).rgb+texture2D(sceneColor,v+vec2(0,pixel.y)).rgb+texture2D(sceneColor,v-vec2(0,pixel.y)).rgb)*.25;
 c=mix(c,nearC,smoothstep(.045,.45,length(c-nearC))*.22);
 c*=exp(-min(ao*.20,.52)*(1.-smoothstep(65.,210.,depth)));
 c+=glow*(.006+.019*dark)*(1.-smoothstep(170.,230.,depth));
 }
 float veil=(1.-exp(-depth*(.00029+.00058*windStrength)))*exp(-max(0.,world.y)*.0036);
 veil*=mix(1.,.18,smoothstep(35.,320.,eye.y));
 c=mix(c,haze,veil*(.62-.18*dark)*(1.-step(planes.y*.995,depth)));
 // Preserve lamp colors. Keep low-key shadows cool and clear mids warm.
 float y=dot(c,vec3(.2126,.7152,.0722));
 c=max(vec3(0.),mix(vec3(y),c,1.+(.085-.14*windStrength)*daylight));
 c*=mix(vec3(.975,1.,1.047),vec3(1.049,1.01,.979),smoothstep(.03,.41,y)*daylight);
 c*=1.-.125*dot(v-.5,v-.5);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb+=mix(vec3(.002,.003,.004),vec3(.006,.009,.015),dark)*(1.-smoothstep(0.,.15,gl_FragColor.g));
 #include <colorspace_fragment>
 }`,
    });
    return { buffer, material, uniforms, quad: new FullScreenQuad(material) };
  }, [tier]);
  useEffect(
    () => () => {
      pass.buffer.dispose();
      pass.material.dispose();
      pass.quad.dispose();
    },
    [pass],
  );
  useFrame(({ gl, scene, camera }, dt) => {
    const { buffer, uniforms: u, quad } = pass;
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
    gl.setRenderTarget(buffer);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    quad.render(gl);
  }, 1);
  return null;
}
