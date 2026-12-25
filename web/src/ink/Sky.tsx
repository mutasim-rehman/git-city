"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { inkUniforms, page } from "./language";
import { bendTurn } from "@/components/city/bend";

/**
 * The sky is negative space: a flat field of colour that lets the city read as a
 * silhouette. Clouds are cut shapes with a contour and a shaded belly, drawn once
 * as soft masks and sharpened in the shader, so their edges stay crisp at any size.
 */
const WIDE = 2048, TALL = 384, SPAN = 62;

function cutClouds() {
  const sheet = () => {
    const c = document.createElement("canvas");
    c.width = WIDE;
    c.height = TALL;
    const x = c.getContext("2d", { willReadFrequently: true })!;
    x.fillStyle = "#fff";
    return x;
  };
  const body = sheet(), belly = sheet(), veil = sheet();
  let seed = 20261;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const y = (deg: number) => TALL * (1 - deg / SPAN);
  const disc = (g: CanvasRenderingContext2D, px: number, py: number, r: number, flat = 1) => {
    // Repeat across the seam at the back of the sky.
    for (const o of [-WIDE, 0, WIDE]) {
      if (px + o + r < 0 || px + o - r > WIDE) continue;
      g.beginPath();
      g.ellipse(px + o, py, r, r * flat, 0, 0, Math.PI * 2);
      g.fill();
    }
  };
  /** A few round heads on a flat foot. The shade is one scalloped band along the bottom. */
  const heap = (at: number, base: number, wide: number, high: number) => {
    const foot = y(base), n = Math.max(3, Math.round(wide / 30)), lean = (rand() - 0.5) * 0.7;
    for (const g of [body, belly]) { g.save(); g.beginPath(); g.rect(0, 0, WIDE, foot + 1.5); g.clip(); }
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * 2 - 1, off = t - lean * 0.5 * (1 - t * t), crest = 6 + high * Math.pow(1 - t * t, 0.75) * (0.6 + 0.4 * rand()), r = 7 + crest * (0.36 + 0.14 * rand());
      const px = at + (off * wide) / 2, top = Math.max(0, crest - r);
      const broad = Math.max(r, (wide / n) * 0.78);
      disc(body, px, foot - top, broad, (r * 0.94) / broad);
      for (const o of [-WIDE, 0, WIDE]) body.fillRect(px + o - broad * 0.86, foot - top, broad * 1.72, top + 3);
      const low = 4 + crest * (0.20 + 0.16 * rand());
      disc(belly, px + (wide / n) * 0.4, foot, Math.max(low, (wide / n) * 0.72), low / Math.max(low, (wide / n) * 0.72));
      // Small round heads along the crest.
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI * (0.12 + 0.76 * ((k + rand()) / 3)), small = 4 + crest * (0.13 + 0.10 * rand());
        disc(body, px + Math.cos(a) * broad * 0.86, foot - top + Math.sin(a) * r * 0.86, small, 0.95);
      }
    }
    body.restore();
    belly.restore();
  };
  // Mostly empty paper. Low banks far off, one tall bank to the east and one to the south-west,
  // and a few small clouds higher up. Down the avenue the sky stays clear.
  for (const [at, base, wide, high] of [
    [250, 3, 190, 26], [470, 4, 240, 44], [735, 3, 330, 78], [1010, 4, 150, 22], [1290, 3, 210, 34],
    [1560, 4, 300, 70], [1790, 3, 150, 20], [905, 17, 120, 15], [1395, 21, 90, 10],
  ] as const) heap(at + rand() * 20, base, wide, high);
  // Long thin streaks, stacked like brush marks.
  for (let i = 0; i < 9; i++) {
    const px = rand() * WIDE, deg = 8 + Math.pow(rand(), 0.8) * 44, w = 70 + rand() * 210;
    for (let k = 0; k < 3; k++) disc(veil, px + (rand() - 0.5) * w * 0.9, y(deg) + (k - 1) * 4.5, w * (0.35 + 0.6 * rand()), (1.4 + rand() * 2.2) / w);
  }
  const data = new Uint8Array(WIDE * TALL * 4), soft = sheet();
  [body, belly, veil].forEach((g, channel) => {
    soft.clearRect(0, 0, WIDE, TALL);
    soft.filter = channel === 2 ? "blur(1.2px)" : "blur(1.7px)";
    soft.drawImage(g.canvas, 0, 0);
    const px = soft.getImageData(0, 0, WIDE, TALL).data;
    for (let j = 0; j < TALL; j++) for (let i = 0; i < WIDE; i++) data[((TALL - 1 - j) * WIDE + i) * 4 + channel] = px[(j * WIDE + i) * 4 + 3]!;
  });
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  const map = new T.DataTexture(data, WIDE, TALL);
  map.wrapS = T.RepeatWrapping;
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export const SKY = /* glsl */ `
varying vec3 ray;
uniform vec3 inkTop,inkMid,inkLow,inkInk,inkSun,cloud,cloudShade,toSun;
uniform vec4 inkAir,inkGuide;
uniform float cover,t,still;
uniform sampler2D clouds,inkNoise;
float rand(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void main(){
  vec3 d=normalize(ray);
  float h=d.y,night=inkAir.x;
  vec3 col=mix(inkLow,inkMid,smoothstep(-.02,.17,h));
  col=mix(col,inkTop,smoothstep(.10,.74,h));
  float clear=1.-smoothstep(.45,.95,cover);
  // Stars, drawn as small dots of different sizes.
  if(night>.02&&h>-.02){
    vec3 q=d*96.;vec3 cell=floor(q);
    float s=rand(cell.xy+cell.z*17.3);
    vec3 off=fract(q)-.5-.5*(vec3(rand(cell.yz),rand(cell.zx+3.),rand(cell.xy+7.))-.5);
    float size=.035+.13*pow(fract(s*91.),4.),r=length(off),soft=length(fwidth(q))*.55+.004;
    float star=step(.93,s)*(1.-smoothstep(size-soft,size+soft,r));
    col=mix(col,vec3(.93,.90,.78),star*night*clear*smoothstep(.02,.22,h)*(.55+.45*fract(s*37.)));
  }
  // The North Star, which gives the game its name: a compass star of eight thin points in rings of slightly paler air.
  // It is the first to come out at dusk and the last to go at dawn. The length of its direction is its size, 1 in play.
  float big=length(inkGuide.xyz);vec3 to=inkGuide.xyz/big;
  float lead=smoothstep(.05,.55,night)*clear*min(1.,inkGuide.w),near=dot(d,to);
  if(lead>.002&&near>.985){
    vec3 e=normalize(cross(to,vec3(0.,1.,0.)));vec2 p=vec2(dot(d,e),dot(d,cross(e,to)))/(near*big),q=abs(p),r=abs(vec2(p.x+p.y,p.x-p.y))*.7071;
    float l=length(p),w=length(fwidth(p))*.7+1e-5,beat=(1.+.06*sin(t*2.3)+.04*sin(t*5.1+1.))*max(1.,inkGuide.w);
    float points=max(max(1.-q.x/.0016-q.y/(.034*beat),1.-q.y/.0016-q.x/(.022*beat)),max(1.-r.x/.0013-r.y/(.0088*beat),1.-r.y/.0013-r.x/(.0088*beat)));
    float shape=max(smoothstep(0.,w/.0016*.6,points),1.-smoothstep(.0030-w,.0030+w,l));
    // The rings lighten the sky by a share of its own tone, so they stay faint in the darkest night as well.
    float air=.16*(1.-smoothstep(.058-w,.058+w,l))+.30*(1.-smoothstep(.034-w,.034+w,l)),core=1.-smoothstep(.0145-w,.0145+w,l);
    col+=(col*(air+.7*core)+vec3(.030,.034,.034)*core+vec3(.10,.11,.10)*exp(-l*l*9000.))*beat*lead;
    col=mix(col,vec3(1.,.985,.90),min(1.,shape)*lead);
  }
  // The sun is a plain disc in two flat rings of warmer air. The moon is a crescent.
  float arc=acos(clamp(dot(d,toSun),-1.,1.)),aa=fwidth(arc)+.0006;
  // Neither of them is in the sky while one hands over to the other.
  float high=clear*(1.-still);
  vec3 warm=mix(cloud*1.10,vec3(1.),.25);
  col=mix(col,mix(col,warm,.34),(1.-smoothstep(.150-aa,.150+aa,arc))*high*(1.-night));
  col=mix(col,mix(col,warm,.42),(1.-smoothstep(.088-aa,.088+aa,arc))*high*(1.-.8*night));
  float disc=1.-smoothstep(.040-aa,.040+aa,arc);
  vec3 side=normalize(cross(toSun,vec3(0.,1.,0.)));
  float bite=acos(clamp(dot(d,normalize(toSun+side*.024+vec3(0.,.010,0.))),-1.,1.));
  float moon=disc*smoothstep(.037-aa,.037+aa,bite);
  col=mix(col,mix(vec3(1.,.965,.86),vec3(.95,.90,.74),night),mix(disc,moon,step(.5,night))*high);
  if(h>-.03){
    float az=atan(d.x,d.z)/6.2831853+.5,el=degrees(asin(clamp(h,-1.,1.)))/${SPAN}.;
    // A slow wobble keeps the contour from looking stamped.
    vec2 n=vec2(texture2D(inkNoise,vec2(az*9.,el*1.6)).a,texture2D(inkNoise,vec2(az*9.+.4,el*1.6+.7)).a)-.5;
    vec2 uv=vec2(az+t*.00006,el)+n*vec2(.0016,.010);
    float inside=step(el,1.);
    // Streaks first, far behind.
    float streak=texture2D(clouds,vec2(uv.x+t*.00003,uv.y)).b;
    float se=fwidth(streak)+.02;
    col=mix(col,mix(cloud,col,.35),smoothstep(.42-se,.42+se,streak)*inside*(1.-night*.6)*(1.-.7*smoothstep(.5,1.,cover)));
    vec4 c=texture2D(clouds,uv);
    float e=fwidth(c.r)+.01,body=smoothstep(.5-e,.5+e,c.r)*inside;
    float g=fwidth(c.g)+.012,belly=smoothstep(.5-g,.5+g,c.g);
    vec3 paint=mix(cloud,cloudShade,belly*.62);
    float sink=mix(.72,1.,smoothstep(.0,.16,h));
    float gone=1.-.65*smoothstep(.55,1.,cover);
    col=mix(col,mix(inkMid,paint,sink),body*gone);
    // Contour, one pen wide.
    float rim=1.-smoothstep(.5,1.4,abs(c.r-.5)/max(fwidth(c.r),.004));
    col=mix(col,mix(cloudShade*.70,inkInk,.12),rim*inside*gone*.55*sink*step(.012,fwidth(c.r)));
    // Overcast: flat slabs of cloud, one behind the other.
    float lid=smoothstep(.28,.95,cover);
    if(lid>.01){
      vec2 over=d.xz/(max(h,0.)+.16)*.075+vec2(t*.0009,t*.0003);
      float mass=texture2D(inkNoise,over).a*.7+texture2D(inkNoise,over*2.3+.3).a*.3,me=fwidth(mass)+.004;
      float one=smoothstep(.44-me,.44+me,mass),two=smoothstep(.56-me,.56+me,mass);
      vec3 roof=mix(cloudShade,mix(cloudShade,cloud,.55),one);
      roof=mix(roof,cloud,two);
      col=mix(col,mix(inkLow,roof,smoothstep(.02,.30,h)*.75),lid);
    }
  }
  col=mix(col,inkLow,smoothstep(.0,-.05,h));
  gl_FragColor=vec4(col,1.);
}`;

export function InkSky({ radius, cover }: { radius: number; cover: number }) {
  const map = useMemo(() => cutClouds(), []);
  useEffect(() => () => map.dispose(), [map]);
  const dome = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null),
    turn = useRef(0);
  const uniforms = useMemo(
    () => ({ ...inkUniforms, clouds: { value: map }, cloud: { value: page.cloud }, cloudShade: { value: page.cloudShade }, toSun: { value: page.toSun }, cover: { value: 0 }, t: { value: 0 }, still: { value: 0 } }),
    [map],
  );
  useFrame(({ camera, clock }) => {
    const mesh = dome.current;
    if (!mesh) return;
    mesh.material.uniforms.cover!.value = cover;
    mesh.material.uniforms.t!.value = clock.elapsedTime;
    mesh.material.uniforms.still!.value = page.still;
    mesh.position.copy(camera.position);
    // The sky turns with the bent city, so towers and clouds stay lined up.
    mesh.rotation.y = turn.current;
    turn.current = bendTurn();
  });
  // Drawn after solid things, at the far plane, so hidden sky costs nothing.
  return (
    <mesh ref={dome} renderOrder={1000} frustumCulled={false}>
      <sphereGeometry args={[radius, 32, 24]} />
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        side={T.BackSide}
        vertexShader="varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}"
        fragmentShader={SKY}
      />
    </mesh>
  );
}
