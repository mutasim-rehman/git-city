import { daylight, grain, sunVector, wet, windStrength } from "./Surfaces";
import { stylizedUniforms } from "@/lib/city/stylizedShader";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/**
 * NORTHSTAR — Project Canvas Painterly Post-Resolve
 *
 * Single-pass linear-light illustrated resolve:
 *  - Selective silhouette-only artistic ink lines (strictly on true macro object
 *    depth silhouettes — NEVER on polygon facets or internal intersecting foliage cards!)
 *  - Grounded multi-sample contact ambient occlusion (tires, plinths, walls, roots)
 *  - Soft depth-aware atmospheric sun-mist scattering (replaces geometric cone ray meshes!)
 *  - Height-based valley mist & distant color desaturation (layered mountain perspective)
 *  - Subtle rain-wet flagstone reflections & warm lantern halation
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
      sunVector,
      invProjection: { value: new T.Matrix4() },
      cameraWorld: { value: new T.Matrix4() },
      haze: { value: new T.Color() },
      uShadowTint: stylizedUniforms.uShadowTint,
      uRimColor: stylizedUniforms.uRimColor,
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
uniform vec3 haze,uShadowTint,uRimColor,uHazeMid,uHazeFar,sunVector;

float z(vec2 p){return planes.x/(1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y));}
vec3 viewPos(vec2 uv, float d){
  vec3 r = (invProjection * vec4(uv * 2.0 - 1.0, 1.0, 1.0)).xyz;
  return r * (d / max(0.001, -r.z));
}
float occlude(float d,float range){return smoothstep(.025,.42,d/range)*(1.-smoothstep(1.,2.9,abs(d)/range));}

void main(){
  vec3 c=texture2D(sceneColor,v).rgb, glow=vec3(0.);
  float depth=z(v), ao=0., dark=1.-daylight;
  bool isSky = depth > planes.y * 0.992;
  vec3 ray=(invProjection*vec4(v*2.-1.,1.,1.)).xyz;
  vec3 dirWorld=mat3(cameraWorld)*ray;
  vec3 viewDirW=normalize(dirWorld);
  vec3 eye=cameraWorld[3].xyz;
  vec3 world=eye+dirWorld*depth;

  // 1. Subtle rain-wet cobble & stream-terrace reflections
  if(wet>.015 && !isSky && depth<120. && eye.y>.25){
    vec3 vpC = viewPos(v, depth);
    vec3 vpR = viewPos(v + vec2(pixel.x, 0.0), z(v + vec2(pixel.x, 0.0)));
    vec3 vpU = viewPos(v + vec2(0.0, pixel.y), z(v + vec2(0.0, pixel.y)));
    vec3 vN = normalize(cross(vpR - vpC, vpU - vpC));
    vec3 wN = mat3(cameraWorld) * vN;
    if (wN.y > 0.88) {
      vec4 ripple=texture2D(grain,world.xz*.22)-.5;
      float puddle=smoothstep(.24,.64,texture2D(grain,world.xz*.03).a);
      vec3 N=normalize(vec3(cameraWorld[0].y,cameraWorld[1].y,cameraWorld[2].y));
      vec3 R=reflect(ray,N);
      vec2 scale=.5/vec2(invProjection[0].x,invProjection[1].y);
      float t=${tier === "medium" ? ".36" : ".25"};
      for(int i=0;i<${tier === "medium" ? 8 : 11};i++){
        vec3 test=depth*ray+t*R;
        vec2 uv=.5+scale*test.xy/max(.001,-test.z)+ripple.rg*.005;
        if(uv.y>.995||uv.y<.005||uv.x<.005||uv.x>.995)break;
        float behind=-test.z-z(uv);
        if(behind>0. && behind<.38*t+.52){
          float border=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
          float f=smoothstep(.005,.095,border)*(1.-smoothstep(65.,120.,depth));
          vec3 reflection=texture2D(sceneColor,uv).rgb;
          float refLum=dot(reflection,vec3(.2126,.7152,.0722));
          vec3 styledRef=min(reflection,vec3(2.2))*(.80+.38*smoothstep(.5,1.3,refLum));
          c=mix(c,styledRef,wet*f*(.18+.48*puddle));
          break;
        }
        t=${tier === "medium" ? "t*1.82+.36" : "t*1.52+.25"};
      }
    }
  }

  // 2. Grounded Contact AO, Selective Macro-Silhouette Ink Lines & Soft Lantern Halation
  if(!isSky && depth<240.){
    vec2 dir=vec2(.993,.118);
    for(int i=0;i<6;i++){
      float r=(1.35+float(i)*2.1)*clamp(.00125/pixel.y,.75,1.65);
      vec2 off=dir*r*pixel;
      float a=depth-z(v+off),b=depth-z(v-off),range=clamp(depth*r*pixel.y,.018,.78);
      ao+=max(0.,occlude(a,range)+occlude(b,range)-occlude(abs(a-b)*.5,range)*.58);
      vec3 q=texture2D(sceneColor,v+off).rgb;
      glow+=min(q,vec3(2.0))*smoothstep(.94,1.95,max(q.r,max(q.g,q.b)));
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }

    // Selective silhouette-only line: triggers strictly on foreground side of true macro depth separations
    float dL=z(v-vec2(pixel.x,0.)), dR=z(v+vec2(pixel.x,0.));
    float dU=z(v-vec2(0.,pixel.y)), dD=z(v+vec2(0.,pixel.y));
    float farN = max(max(dL, dR), max(dU, dD));
    float nearN = min(min(dL, dR), min(dU, dD));
    // Require pixel itself to sit on the foreground object (depth <= nearN + 0.25) so background pavement never halos!
    float onForeground = 1.0 - smoothstep(0.08, 0.32, depth - nearN);
    float jump = farN - depth;
    float thresh = max(1.35, depth * 0.09);
    float silEdge = smoothstep(thresh, thresh * 2.2, jump) * onForeground;

    // Attenuate outlines on green foliage canopies so trees read like soft gouache brushwork
    float greenDominance = clamp((c.g - max(c.r, c.b)) * 3.5, 0.0, 1.0);
    float inkDist = (1.0 - smoothstep(26.0, 70.0, depth)) * (1.0 - greenDominance * 0.78);
    float inkMask = clamp(silEdge * inkDist, 0.0, 1.0);

    // Colored sepia/slate-indigo artistic line blended from local pigment (never stark black!)
    vec3 inkCol = mix(c * 0.36, uShadowTint * 0.26, 0.42);
    c = mix(c, inkCol, inkMask * (0.30 - 0.10 * uRainMood));

    // Rich grounded contact shadows & crevice ambient occlusion
    float aoAmt = min(ao * 0.25, 0.56) * (1.0 - smoothstep(65.0, 195.0, depth));
    vec3 aoTint = mix(vec3(0.34, 0.39, 0.48), uShadowTint * 0.64, 0.65);
    c = mix(c, c * aoTint, aoAmt);

    // Gentle warm halation around glowing lanterns & evening windows (never washed-out bloom)
    c += glow * (0.006 + 0.026 * dark + 0.012 * uRainMood + 0.008 * uSunsetFactor) * (1.0 - smoothstep(140.0, 230.0, depth));
  }

  // 3. Height-Based Valley Mist, Distant Color Desaturation & Soft Depth-Aware Sun Scattering
  if(!isSky){
    // Distant pigment desaturation before atmospheric tinting (true painted aerial perspective!)
    float desatAmt = smoothstep(85.0, 680.0, depth) * 0.58;
    float dLum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(c, vec3(dLum), desatAmt);

    // Height-based valley mist settling over stream basin & forest floor + layered ridge haze
    float distFactor = 1.0 - exp(-depth * (0.00085 + 0.00055 * windStrength + 0.00070 * uRainMood));
    float midBand = smoothstep(65.0, 340.0, depth);
    float farBand = smoothstep(260.0, 1150.0, depth);
    float valleyMist = exp(-max(0.0, world.y + 1.5) * 0.026);
    valleyMist *= mix(1.0, 0.35, smoothstep(45.0, 240.0, eye.y));

    vec3 atmoColor = mix(uHazeMid, mix(uHazeFar, haze, 0.58), farBand);
    float veil = clamp(distFactor * (0.36 + 0.52 * valleyMist) + midBand * 0.22 * (0.42 + 0.58 * valleyMist), 0.0, 0.90);
    c = mix(c, atmoColor, veil * (0.80 - 0.12 * dark));

    // Soft depth-aware directional atmospheric sun-scatter (natural aerial shafts behind foreground silhouettes!)
    float sunAlign = max(0.0, dot(viewDirW, normalize(sunVector)));
    float scatterPhase = pow(sunAlign, 5.5) * 0.65 + pow(sunAlign, 18.0) * 0.35;
    float depthGate = smoothstep(16.0, 145.0, depth) * (0.45 + 0.55 * valleyMist);
    vec3 scatterCol = mix(uRimColor, vec3(1.0, 0.76, 0.48), uSunsetFactor * 0.55);
    c += scatterCol * scatterPhase * depthGate * (0.11 + 0.14 * uSunsetFactor) * daylight * (1.0 - 0.72 * uRainMood);
  } else {
    // Soft sunward horizon bloom tying sky seamlessly to distant mountain crests
    float sunAlign = max(0.0, dot(viewDirW, normalize(sunVector)));
    float horizMask = 1.0 - smoothstep(0.0, 0.22, max(0.0, viewDirW.y));
    c += uRimColor * pow(sunAlign, 6.0) * horizMask * (0.08 + 0.10 * uSunsetFactor) * daylight * (1.0 - 0.75 * uRainMood);
  }

  // 4. Balanced Painterly Color Finish (ZERO neon oversaturation!)
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float satTune = 1.0 + 0.03 * uSunsetFactor - 0.04 * uRainMood;
  c = max(vec3(0.0), mix(vec3(luma), c, satTune));
  vec3 coolShadowLift = mix(vec3(0.96, 1.00, 1.05), uShadowTint * 1.15 + vec3(0.48), 0.24);
  vec3 warmSunLift = mix(vec3(1.03, 1.00, 0.96), vec3(1.07, 0.99, 0.91), uSunsetFactor);
  c *= mix(coolShadowLift, warmSunLift, smoothstep(0.05, 0.52, luma));
  c *= 1.0 - 0.08 * dot(v - 0.5, v - 0.5);

  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  gl_FragColor.rgb+=mix(vec3(.003,.005,.008),vec3(.011,.021,.036),dark)*(1.-smoothstep(0.,.18,gl_FragColor.g));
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
