import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

// A single linear-light resolve. Paired depth samples cancel planar slopes.
export function Print({ high, night }: { high: boolean; night: boolean }) {
  const pass = useMemo(() => {
    const buffer = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      depthTexture: new T.DepthTexture(1, 1),
      samples: high ? 4 : 0,
    });
    const uniforms = {
      sceneColor: { value: buffer.texture },
      depthMap: { value: buffer.depthTexture },
      pixel: { value: new T.Vector2() },
      planes: { value: new T.Vector2() },
      dark: { value: 0 },
    };
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D sceneColor,depthMap;uniform vec2 pixel,planes;uniform float dark;
 float z(vec2 p){return planes.x/(1.-texture2D(depthMap,p).r*(1.-planes.x/planes.y));}
 float occlude(float d,float range){return smoothstep(.035,.48,d/range)*(1.-smoothstep(1.,3.5,abs(d)/range));}
 void main(){
 vec3 c=texture2D(sceneColor,v).rgb, glow=vec3(0.);
 float depth=z(v),ao=0.;vec2 dir=vec2(.993,.118);
 for(int i=0;i<6;i++){
 float r=2.+float(i)*1.92;
 vec2 off=dir*r*pixel;
 float a=depth-z(v+off),b=depth-z(v-off),range=max(.012,depth*r*pixel.y);
 ao+=max(0.,occlude(a,range)+occlude(b,range)-occlude(abs(a-b)*.5,range)*.6);
 vec3 q=texture2D(sceneColor,v+off).rgb;
 glow+=min(q,vec3(1.7))*smoothstep(.78,1.55,max(q.r,max(q.g,q.b)));
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 }
 // Luma-aware subpixel edge blend on the single-sample tier.
 vec3 nearC=(texture2D(sceneColor,v+vec2(pixel.x,0)).rgb+texture2D(sceneColor,v-vec2(pixel.x,0)).rgb+texture2D(sceneColor,v+vec2(0,pixel.y)).rgb+texture2D(sceneColor,v-vec2(0,pixel.y)).rgb)*.25;
 c=mix(c,nearC,smoothstep(.045,.45,length(c-nearC))*.24);
 c*=exp(-ao*.14);
 c+=glow*(.012+.045*dark);
 c*=vec3(1.05,1.,.963)*(1.18+dark*.22);
 c=c*(1.+c*.35)/(1.+c*.78);
 c=mix(c,vec3(dot(c,vec3(.25,.65,.1))),.055);
 c+=vec3(.001,.004,.011)*(1.-smoothstep(.0,.26,c.g));
 c*=1.-.44*dot(v-.5,v-.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    });
    return { buffer, material, uniforms, quad: new FullScreenQuad(material) };
  }, [high]);
  useEffect(
    () => () => {
      pass.buffer.dispose();
      pass.material.dispose();
      pass.quad.dispose();
    },
    [pass],
  );
  useFrame(({ gl, scene, camera }) => {
    const { buffer, uniforms: u, quad } = pass;
    const cam = camera as T.PerspectiveCamera;
    const { width, height } = gl.domElement;
    buffer.setSize(width, height);
    u.pixel.value.set(1 / width, 1 / height);
    u.planes.value.set(cam.near, cam.far);
    Object.assign(u.dark,{value:night?1:0});
    gl.setRenderTarget(buffer);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    quad.render(gl);
  }, 1);
  return null;
}
