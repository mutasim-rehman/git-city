import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
// Depth in world units. Resolve a multisampled negative before the focus pull.
export function lens(w, h) {
  const target = new T.WebGLRenderTarget(w, h, {
    samples: 4,
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(w, h),
  });
  const uniforms = {
    rgb: { value: target.texture },
    z: { value: target.depthTexture },
    distanceM: { value: 6 },
    iris: { value: 40 },
    pixel: { value: new T.Vector2(1 / w, 1 / h) },
  };
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
 varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
 varying vec2 q;uniform sampler2D rgb,z;uniform float distanceM,iris;uniform vec2 pixel;
 void main(){
 float dist=.15/(1.-texture2D(z,q).x*(1.-.15/10000.));
 float r=min(7.,iris*abs(1./dist-1./distanceM));
 vec3 c=texture2D(rgb,q).rgb;
 if(r>.35){
 for(int j=0;j<24;j++){
 float i=float(j)+.5;vec2 p=vec2(cos(i*2.4),sin(i*2.4))*sqrt(i/24.);
 c+=texture2D(rgb,q+pixel*p*r).rgb;
 }
 c/=25.;
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  );
  return (gl, scene, camera, focus, iris) => {
    uniforms.distanceM.value = focus;
    uniforms.iris.value = (iris * w) / 1920;
    gl.setRenderTarget(target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    quad.render(gl);
  };
}
// Only the six steel spokes on each wheel rotate. The calipers stay fixed.
export function roll(actor, distance) {
  const g = actor.children[0].children[1].geometry,
    p = g.attributes.position;
  if (!g.userData.spokes) {
    const a = [];
    for (let i = 0; i < p.count; i++) {
      const x = Math.abs(p.getX(i)),
        y = p.getY(i) - 0.79,
        z = p.getZ(i),
        center = z < 0 ? -4.51 * 0.625 : 4.51 * 0.615;
      if (
        Math.abs(x - 2.34) < 0.036 &&
        Math.abs(Math.hypot(y, z - center) - 0.393) < 0.007
      )
        a.push([i, y, z - center, center]);
    }
    g.userData.spokes = a;
  }
  const c = Math.cos(-distance / 0.79),
    s = Math.sin(-distance / 0.79);
  for (const [i, y, z, center] of g.userData.spokes) {
    p.setY(i, 0.79 + c * y - s * z);
    p.setZ(i, center + s * y + c * z);
  }
  p.needsUpdate = true;
}
