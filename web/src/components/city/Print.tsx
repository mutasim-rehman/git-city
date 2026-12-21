import { daylight, grain, wet, windStrength } from "./Surfaces";
import { stylizedUniforms } from "@/lib/city/stylizedShader";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/**
 * NORTHSTAR — Project Canvas Post-Processing Resolve
 *
 * Single-pass linear-light stylized resolve combining:
 *  - Selective, subtle silhouette ink outlines on true depth discontinuities
 *  - Soft contact ambient occlusion
 *  - Stylized wet-street rain reflections with warm lantern highlights
 *  - Firewatch-inspired multi-band layered atmospheric perspective
 *  - Distance-dependent mood color grading & warm painterly halation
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
float occlude(float d,float range){return smoothstep(.032,.46,d/range)*(1.-smoothstep(1.,3.2,abs(d)/range));}

void main(){
  vec3 c=texture2D(sceneColor,v).rgb, glow=vec3(0.);
  float depth=z(v), ao=0., dark=1.-daylight;
  bool isSky = depth > planes.y * 0.992;
  vec3 ray=(invProjection*vec4(v*2.-1.,1.,1.)).xyz;
  vec3 dirWorld=mat3(cameraWorld)*ray;
  vec3 eye=cameraWorld[3].xyz;
  vec3 world=eye+dirWorld*depth;

  // 1. Stylized wet-street reflections (Rain & Night entertainment streets)
  if(wet>.015 && abs(world.y-.072)<.085 && depth<130. && eye.y>.25){
    vec4 ripple=texture2D(grain,world.xz*.21)-.5;
    float puddle=smoothstep(.26,.64,texture2D(grain,world.xz*.025).a);
    vec3 N=vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y);
    vec3 R=reflect(ray,N);
    vec2 scale=.5/vec2(invProjection[0].x,invProjection[1].y);
    float t=${tier === "medium" ? ".36" : ".25"};
    for(int i=0;i<${tier === "medium" ? 8 : 11};i++){
      vec3 test=depth*ray+t*R;
      vec2 uv=.5+scale*test.xy/max(.001,-test.z)+ripple.rg*.007;
      if(uv.y>.995||uv.y<.005||uv.x<.005||uv.x>.995)break;
      float behind=-test.z-z(uv);
      if(behind>0. && behind<.36*t+.48){
        float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
        float f=smoothstep(.005,.095,border)*(1.-smoothstep(75.,130.,depth));
        vec3 reflection=texture2D(sceneColor,uv).rgb;
        // Boost warm signage/lantern reflections in rain puddles
        float refLum=dot(reflection,vec3(.2126,.7152,.0722));
        vec3 styledRef=min(reflection,vec3(2.4))*(.78+.38*smoothstep(.55,1.4,refLum));
        c=mix(c,styledRef,wet*f*(.16+.56*puddle));
        break;
      }
      t=${tier === "medium" ? "t*1.82+.36" : "t*1.52+.25"};
    }
  }

  // 2. Soft contact AO, painterly halation bloom, and selective silhouette ink outlines
  if(!isSky && depth<260.){
    vec2 dir=vec2(.993,.118);
    for(int i=0;i<6;i++){
      float r=(1.45+float(i)*2.05)*clamp(.00125/pixel.y,.75,1.65);
      vec2 off=dir*r*pixel;
      float a=depth-z(v+off),b=depth-z(v-off),range=clamp(depth*r*pixel.y,.02,.70);
      ao+=max(0.,occlude(a,range)+occlude(b,range)-occlude(abs(a-b)*.5,range)*.62);
      vec3 q=texture2D(sceneColor,v+off).rgb;
      glow+=min(q,vec3(2.1))*smoothstep(.92,1.95,max(q.r,max(q.g,q.b)));
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }

    // Selective subtle silhouette ink (true depth jumps only — suppresses flat surfaces & distant noise)
    float dL=z(v-vec2(pixel.x,0.)), dR=z(v+vec2(pixel.x,0.));
    float dU=z(v-vec2(0.,pixel.y)), dD=z(v+vec2(0.,pixel.y));
    float slopeX=abs((dR-depth)-(depth-dL));
    float slopeY=abs((dD-depth)-(depth-dU));
    float jump=max(max(abs(dR-depth),abs(dL-depth)),max(abs(dU-depth),abs(dD-depth)));
    float relJump=jump/max(depth*0.032,0.55);
    float curvature=(slopeX+slopeY)/max(depth*0.045,0.65);
    float outline=smoothstep(1.15,2.45,relJump)*smoothstep(0.55,1.45,curvature);
    // Fade outlines cleanly with distance and suppress near-horizontal ground deck
    outline*=(1.-smoothstep(48.,175.,depth))*smoothstep(0.14,0.45,abs(world.y-0.06)+step(1.2,abs(dirWorld.y)*depth*0.05));
    // Colored dark ink line (warm sepia-indigo, never harsh #000)
    vec3 inkColor=mix(uShadowTint*0.36,vec3(0.08,0.11,0.18),0.45);
    c=mix(c,inkColor,outline*(0.34-0.12*uRainMood));

    // Subtle anti-alias smooth on single-sample tier
    vec3 nearC=(texture2D(sceneColor,v+vec2(pixel.x,0)).rgb+texture2D(sceneColor,v-vec2(pixel.x,0)).rgb+texture2D(sceneColor,v+vec2(0,pixel.y)).rgb+texture2D(sceneColor,v-vec2(0,pixel.y)).rgb)*.25;
    c=mix(c,nearC,smoothstep(.05,.42,length(c-nearC))*.18);

    // Soft colored contact occlusion
    float aoAmt=min(ao*.19,.48)*(1.-smoothstep(68.,215.,depth));
    c=mix(c,c*mix(vec3(0.45),uShadowTint*0.72,0.55),aoAmt);

    // Warm animated-film lantern & marquee halation glow
    c+=glow*(.009+.026*dark+.012*uRainMood+.008*uSunsetFactor)*(1.-smoothstep(185.,260.,depth));
  }

  // 3. Firewatch-inspired multi-band layered atmospheric perspective
  if(!isSky){
    float distFactor=1.-exp(-depth*(.00038+.00052*windStrength+.00048*uRainMood));
    float midBand=smoothstep(95.,620.,depth);
    float farBand=smoothstep(480.,2100.,depth);
    float valleyMist=exp(-max(0.,world.y-2.)*.0048);
    valleyMist*=mix(1.,.24,smoothstep(45.,340.,eye.y));
    vec3 atmoColor=mix(uHazeMid,mix(uHazeFar,haze,0.5),farBand);
    float veil=clamp(distFactor*(0.42+0.44*valleyMist)+midBand*0.14*(0.5+0.5*valleyMist),0.,0.92);
    c=mix(c,atmoColor,veil*(0.76-0.14*dark));
  }

  // 4. Distance-dependent artistic color grading (vibrant animated-film warmth + luminous colored shadows)
  float luma=dot(c,vec3(.2126,.7152,.0722));
  // Gentle vibrance lift so foliage, terracotta, and skies read like an animated film
  float satBoost=1.+(0.13-0.06*uRainMood)*daylight+0.07*uSunsetFactor+0.05*dark;
  c=max(vec3(0.),mix(vec3(luma),c,satBoost));
  // Split-tone: cool chromatic shadows -> warm golden highlights
  vec3 coolLift=mix(vec3(.96,1.00,1.06),uShadowTint*1.35+vec3(0.42),0.28);
  vec3 warmHi=mix(vec3(1.04,1.01,.96),vec3(1.09,1.00,.91),uSunsetFactor);
  c*=mix(coolLift,warmHi,smoothstep(.04,.52,luma));
  // Soft cinematic edge vignette
  c*=1.-.105*dot(v-.5,v-.5);

  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  // Keep night shadows readable and chromatic rather than crushed black
  gl_FragColor.rgb+=mix(vec3(.004,.006,.009),vec3(.012,.022,.038),dark)*(1.-smoothstep(0.,.18,gl_FragColor.g));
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
