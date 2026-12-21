import { daylight, grain, wet, windStrength } from "./Surfaces";
import { stylizedUniforms } from "@/lib/city/stylizedShader";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/**
 * NORTHSTAR — Project Canvas NPR Illustrated Post-Resolve
 *
 * Single-pass linear-light illustrated resolve featuring:
 *  - Selective hand-drawn ink outlines combining BOTH depth discontinuities AND
 *    reconstructed view-space surface normal creases (zero extra render passes!)
 *  - Soft colored contact ambient occlusion
 *  - Stylized rain-wet street reflections with glowing lantern streaks
 *  - Firewatch / Pathless multi-band atmospheric perspective (cool teal mist ->
 *    colored ridge silhouettes -> luminous horizon sky)
 *  - Warm animated-film halation around lanterns, cabin windows, campfire & signs
 */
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
      uShadowTint: stylizedUniforms.uShadowTint,
      uHazeMid: stylizedUniforms.uHazeMid,
      uHazeFar: stylizedUniforms.uHazeFar,
      uSunsetFactor: stylizedUniforms.uSunsetFactor,
      uRainMood: stylizedUniforms.uRainMood,
    };
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 v;
uniform sampler2D sceneColor,depthMap,grain;
uniform vec2 pixel,planes;
uniform float daylight,windStrength,wet,uSunsetFactor,uRainMood;
uniform mat4 invProjection,cameraWorld;
uniform vec3 haze,uShadowTint,uHazeMid,uHazeFar;

float z(vec2 p){return planes.x/(1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y));}
vec3 viewPos(vec2 uv, float d){
  vec3 r = (invProjection * vec4(uv * 2.0 - 1.0, 1.0, 1.0)).xyz;
  return r * (d / max(0.001, -r.z));
}
float occlude(float d,float range){return smoothstep(.032,.46,d/range)*(1.-smoothstep(1.,3.2,abs(d)/range));}

void main(){
  vec3 c=texture2D(sceneColor,v).rgb, glow=vec3(0.);
  float depth=z(v), ao=0., dark=1.-daylight;
  bool isSky = depth > planes.y * 0.992;
  vec3 ray=(invProjection*vec4(v*2.-1.,1.,1.)).xyz;
  vec3 dirWorld=mat3(cameraWorld)*ray;
  vec3 eye=cameraWorld[3].xyz;
  vec3 world=eye+dirWorld*depth;

  // 1. Stylized rain-wet cobblestone & road reflections (warm glowing lantern pools!)
  if(wet>.015 && !isSky && depth<140. && eye.y>.25){
    vec3 vpC = viewPos(v, depth);
    vec3 vpR = viewPos(v + vec2(pixel.x, 0.0), z(v + vec2(pixel.x, 0.0)));
    vec3 vpU = viewPos(v + vec2(0.0, pixel.y), z(v + vec2(0.0, pixel.y)));
    vec3 vN = normalize(cross(vpR - vpC, vpU - vpC));
    vec3 wN = mat3(cameraWorld) * vN;
    if (wN.y > 0.88) {
      vec4 ripple=texture2D(grain,world.xz*.22)-.5;
      float puddle=smoothstep(.22,.62,texture2D(grain,world.xz*.03).a);
      vec3 N=normalize(vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y));
      vec3 R=reflect(ray,N);
      vec2 scale=.5/vec2(invProjection[0].x,invProjection[1].y);
      float t=${tier === "medium" ? ".36" : ".25"};
      for(int i=0;i<${tier === "medium" ? 8 : 11};i++){
        vec3 test=depth*ray+t*R;
        vec2 uv=.5+scale*test.xy/max(.001,-test.z)+ripple.rg*.006;
        if(uv.y>.995||uv.y<.005||uv.x<.005||uv.x>.995)break;
        float behind=-test.z-z(uv);
        if(behind>0. && behind<.38*t+.52){
          float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
          float f=smoothstep(.005,.095,border)*(1.-smoothstep(75.,140.,depth));
          vec3 reflection=texture2D(sceneColor,uv).rgb;
          float refLum=dot(reflection,vec3(.2126,.7152,.0722));
          vec3 styledRef=min(reflection,vec3(2.6))*(.82+.44*smoothstep(.5,1.3,refLum));
          c=mix(c,styledRef,wet*f*(.20+.54*puddle));
          break;
        }
        t=${tier === "medium" ? "t*1.82+.36" : "t*1.52+.25"};
      }
    }
  }

  // 2. Selective hand-drawn ink outlines (depth jumps + normal creases), colored AO & warm glow
  if(!isSky && depth<290.){
    vec2 dir=vec2(.993,.118);
    for(int i=0;i<6;i++){
      float r=(1.45+float(i)*2.05)*clamp(.00125/pixel.y,.75,1.65);
      vec2 off=dir*r*pixel;
      float a=depth-z(v+off),b=depth-z(v-off),range=clamp(depth*r*pixel.y,.02,.70);
      ao+=max(0.,occlude(a,range)+occlude(b,range)-occlude(abs(a-b)*.5,range)*.62);
      vec3 q=texture2D(sceneColor,v+off).rgb;
      glow+=min(q,vec3(2.4))*smoothstep(.88,1.88,max(q.r,max(q.g,q.b)));
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }

    // Reconstruct geometric depth + surface normal creases for clean illustrated ink lines
    float dL=z(v-vec2(pixel.x,0.)), dR=z(v+vec2(pixel.x,0.));
    float dU=z(v-vec2(0.,pixel.y)), dD=z(v+vec2(0.,pixel.y));
    float slopeX=abs((dR-depth)-(depth-dL));
    float slopeY=abs((dD-depth)-(depth-dU));
    float jump=max(max(abs(dR-depth),abs(dL-depth)),max(abs(dU-depth),abs(dD-depth)));
    float depthEdge=smoothstep(0.95,2.15,jump/max(depth*0.026,0.42))
                   *smoothstep(0.42,1.20,(slopeX+slopeY)/max(depth*0.038,0.52));

    // Normal-crease ink line (catches eaves, roof ridges, stone walls, window frames, cars!)
    vec3 pC=viewPos(v,depth);
    vec3 pL=viewPos(v-vec2(pixel.x,0.),dL), pR=viewPos(v+vec2(pixel.x,0.),dR);
    vec3 pU=viewPos(v-vec2(0.,pixel.y),dU), pD=viewPos(v+vec2(0.,pixel.y),dD);
    vec3 nA=normalize(cross(pR-pC,pD-pC));
    vec3 nB=normalize(cross(pL-pC,pU-pC));
    float normalCrease=smoothstep(0.32,0.72,1.0-dot(nA,nB))*(1.0-smoothstep(24.,95.,depth));

    // Fade ink cleanly into distance fog so distant hills remain pure painterly silhouettes!
    float inkDist=1.0-smoothstep(65.,210.,depth);
    float inkMask=clamp(max(depthEdge,normalCrease*0.62)*inkDist,0.0,1.0);
    // Warm dark-indigo/sepia illustrated ink (never harsh pure black!)
    vec3 inkCol=mix(vec3(0.08,0.09,0.16),uShadowTint*0.28,0.42);
    c=mix(c,inkCol,inkMask*(0.58-0.16*uRainMood));

    // Soft colored contact AO
    float aoAmt=min(ao*.20,.50)*(1.-smoothstep(72.,220.,depth));
    c=mix(c,c*mix(vec3(0.38,0.42,0.52),uShadowTint*0.68,0.62),aoAmt);

    // Warm animated-film lantern, cabin window & campfire halation bloom
    c+=glow*(.012+.032*dark+.016*uRainMood+.010*uSunsetFactor)*(1.-smoothstep(190.,290.,depth));
  }

  // 3. Firewatch / Pathless layered atmospheric color perspective
  if(!isSky){
    float distFactor=1.-exp(-depth*(.00068+.00062*windStrength+.00065*uRainMood));
    float midBand=smoothstep(75.,420.,depth);
    float farBand=smoothstep(300.,1350.,depth);
    float valleyMist=exp(-max(0.,world.y-1.)*.012);
    valleyMist*=mix(1.,.28,smoothstep(55.,320.,eye.y));
    vec3 atmoColor=mix(uHazeMid,mix(uHazeFar,haze,0.55),farBand);
    float veil=clamp(distFactor*(0.38+0.48*valleyMist)+midBand*0.18*(0.45+0.55*valleyMist),0.,0.92);
    c=mix(c,atmoColor,veil*(0.78-0.10*dark));
  }

  // 4. Illustrated color script finish (saturated harmonious mids + warm golden highlights + chromatic shadows)
  float luma=dot(c,vec3(.2126,.7152,.0722));
  float satBoost=1.+(0.18-0.05*uRainMood)*daylight+0.12*uSunsetFactor+0.08*dark;
  c=max(vec3(0.),mix(vec3(luma),c,satBoost));
  vec3 coolLift=mix(vec3(.95,1.00,1.07),uShadowTint*1.28+vec3(0.45),0.32);
  vec3 warmHi=mix(vec3(1.05,1.01,.95),vec3(1.10,1.00,.89),uSunsetFactor);
  c*=mix(coolLift,warmHi,smoothstep(.04,.52,luma));
  c*=1.-.10*dot(v-.5,v-.5);

  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  // Keep night scenes rich teal-navy & readable (Image 1 & 3 aesthetic)
  gl_FragColor.rgb+=mix(vec3(.004,.006,.009),vec3(.014,.026,.044),dark)*(1.-smoothstep(0.,.20,gl_FragColor.g));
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
