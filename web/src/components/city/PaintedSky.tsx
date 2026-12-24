"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { colourScript, screenColour, stormSky } from "@/lib/city/artDirection";
import { cloudLit, cloudMap, cloudShade, grain, skyHigh, skyLow, sunGlow } from "./Surfaces";
import { bendTurn } from "./bend";
import { SPAN, paintClouds } from "./Cumulus";

// A painted sky: deep blue overhead, pale at the horizon, tall white cumulus with
// soft blue shade, thin streaks above, light rays at sunset and stars at night.
const fragment = `
varying vec3 ray;
uniform float t,day,high,cloud;
uniform vec3 sun,zenith,middle,horizon,sunTint,lit,half_,shade;
uniform sampler2D far,near,grain;
float rand(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
// Light one painted cloud from the true direction of the sun.
vec4 heaps(sampler2D map,vec2 uv,vec2 glow,float backlit){
  // Slow noise bends the outline, so a heap reads as vapour and not as a pile of balls.
  vec2 q=uv*vec2(4.,1.);
  vec2 slow=vec2(texture2D(grain,q*.9).a,texture2D(grain,q*.9+vec2(.37,.61)).a)-.5;
  vec2 quick=vec2(texture2D(grain,q*3.1+.3).a,texture2D(grain,q*3.1+vec2(.83,.17)).a)-.5;
  uv+=(slow*.050+quick*.020)*vec2(.25,1.);
  vec4 c=texture2D(map,uv);
  if(c.a<.004)return vec4(0.);
  // The broad form carries the light; the small lobes sit on top of it.
  vec4 wide=texture2D(map,uv+vec2(.0045,.010))+texture2D(map,uv+vec2(-.0045,.010))+texture2D(map,uv+vec2(.0045,-.016))+texture2D(map,uv+vec2(-.0045,-.016));
  c.rgb=mix(c.rgb,wide.rgb*.25,.42*step(.5,wide.a*.25));
  vec2 n=c.rg*2.-1.;
  // Whatever stands between this spot and the sun shades it.
  vec4 above=texture2D(map,uv+glow*vec2(.012,.046));
  float held=above.a*smoothstep(-.02,.16,c.b-above.b+.10);
  float brush=texture2D(grain,uv*vec2(13.,3.2)).a-.5;
  float tone=dot(n,glow)*.46+.30+.26*c.b+.16*brush-.14*held;
  vec3 col=mix(shade,half_,smoothstep(.20,.42,tone));
  col=mix(col,lit,smoothstep(.46,.66,tone));
  // Thin edges near the sun light up.
  col=mix(col,lit*1.12,backlit*(1.-smoothstep(.35,.95,c.a)*.55));
  return vec4(col,smoothstep(.12,.88,c.a));
}
void main(){
  vec3 d=normalize(ray);
  float h=max(d.y,0.),el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,d.z);
  float sunAmt=max(dot(d,sun),0.),r=length(d-sun),low=1.-smoothstep(.0,.62,high);

  vec3 col=mix(horizon,middle,smoothstep(.0,.20,h));
  col=mix(col,zenith,smoothstep(.13,.62,h));
  // The side of the sky near the sun carries its colour.
  col=mix(col,sunTint,day*(.10+.30*low)*pow(sunAmt,3.)*(1.-smoothstep(.1,.75,h)*.6));

  // Stars and a pale band of the galaxy.
  float dark=1.-smoothstep(.02,.4,day);
  if(dark>.01&&d.y>-.02){
    vec3 q=d*110.;vec3 cell=floor(q);
    float s=rand(cell.xy+cell.z*17.3);
    vec3 off=fract(q)-.5-.5*(vec3(rand(cell.yz),rand(cell.zx+3.),rand(cell.xy+7.))-.5);
    float star=step(.90,s)*(1.-smoothstep(.03,.09+.26*pow(fract(s*91.),3.),length(off)));
    star*=.65+.35*sin(t*(1.+3.*fract(s*37.))+s*60.);
    float band=1.-smoothstep(.0,.34,abs(dot(d,normalize(vec3(.62,.30,.55)))+.16*(texture2D(grain,d.xz*.33).a-.5)));
    float dust=texture2D(grain,vec2(az,el)*.7).a*texture2D(grain,vec2(az,el)*2.3).a;
    col+=dark*(1.-cloud)*smoothstep(.0,.25,h)*(vec3(.85,.92,1.)*star*2.4+mix(vec3(.10,.34,.46),vec3(.42,.16,.44),smoothstep(.12,.42,dust))*band*band*(.35+1.5*dust));
  }

  // Sun by day, moon by night, each with a soft halo.
  float veil=1.-.88*cloud;
  float disc=day>.18?.034:.026;
  float moonFace=day>.18?1.:.82+.18*smoothstep(.42,.58,texture2D(grain,(d.xy-sun.xy)*7.).a);
  col+=sunTint*(pow(sunAmt,240.)*.55+pow(sunAmt,26.)*.16)*veil*(.35+.65*day);
  col=mix(col,mix(sunTint,vec3(1.),.7)*2.6*moonFace,(1.-smoothstep(disc*.88,disc,r))*veil);

  if(d.y>-.05){
    // High streaks, combed by the wind.
    vec2 plane=d.xz/(h+.22);
    vec2 comb=vec2(dot(plane,vec2(.92,.39)),dot(plane,vec2(-.39,.92)))+vec2(t*.0016,0.);
    comb.y+=.55*sin(comb.x*1.3)+.35*texture2D(grain,comb*.035).a;
    float wisp=texture2D(grain,comb*vec2(.050,.21)).a,patchy=texture2D(grain,comb*.043+.4).a;
    float fibre=texture2D(grain,comb*vec2(.10,.85)).a;
    float streak=smoothstep(.50,.80,wisp*.70+fibre*.32)*smoothstep(.46,.66,patchy)*smoothstep(.12,.40,h);
    col=mix(col,mix(half_,lit,.6),streak*.55*(1.-cloud*.7));

    vec3 local=vec3(sin(atan(sun.x,sun.z)-az)*sqrt(max(0.,1.-sun.y*sun.y)),sun.y,0.);
    // Low sun reaches under the clouds; otherwise the light comes from above.
    vec2 glow=normalize(vec2(local.x*1.1,max(.24,.50+local.y*.7-.36*low*day)));
    float back=pow(sunAmt,5.)*.75*day*veil;
    float deg=degrees(el);
    vec2 uv=vec2(az/3.14159265+.5+t*.00009,(deg-(${SPAN.low}.))/${SPAN.high - SPAN.low}.);
    float inside=smoothstep(0.,.04,uv.y)*(1.-smoothstep(.94,1.,uv.y));
    vec4 c=heaps(far,uv,glow,back);
    // Distance fades the feet of the clouds into the haze.
    c.rgb=mix(horizon,c.rgb,.34+.66*smoothstep(.02,.24,h));
    col=mix(col,c.rgb,c.a*inside*(1.-.55*smoothstep(.55,1.,cloud)));
    uv=vec2(az/3.14159265+.21+t*.00030,uv.y);
    c=heaps(near,uv,glow,back);
    c.rgb=mix(horizon,c.rgb,.62+.38*smoothstep(.02,.24,h));
    col=mix(col,c.rgb,c.a*inside*(1.-.5*smoothstep(.55,1.,cloud)));

    // Overcast: one broad soft ceiling with paler breaks.
    float lid=smoothstep(.30,.95,cloud);
    if(lid>0.){
      vec2 over=d.xz/(h+.14)*.09+vec2(t*.0011,t*.0004);
      float mass=texture2D(grain,over).a*.62+texture2D(grain,over*2.7+.3).a*.38;
      vec3 roof=mix(shade,half_,smoothstep(.40,.62,mass));
      col=mix(col,mix(horizon,roof,smoothstep(.0,.26,h)),lid*(.62+.38*smoothstep(.36,.60,mass)));
    }
    // Light rays fanning out from a low sun.
    float fan=atan(d.y-sun.y,dot(d.xz,vec2(sun.z,-sun.x)));
    float beams=smoothstep(.40,.66,texture2D(grain,vec2(fan*.62,.37+t*.0006)).a)*.7+.3*smoothstep(.45,.6,texture2D(grain,vec2(fan*1.7,.71)).a);
    col+=sunTint*beams*pow(sunAmt,3.4)*(1.-smoothstep(.0,.30,r)*.35)*low*day*veil*.20;
  }
  col=mix(col,horizon,smoothstep(.012,-.03,d.y));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const cover = new T.Color();

export function FestivalSky({
  radius,
  climate,
}: {
  climate: import("./Climate").Climate;
  radius: number;
}) {
  const gl = useThree((s) => s.gl);
  const clouds = useMemo(() => paintClouds(gl), [gl]);
  useEffect(() => {
    const before = cloudMap.value;
    cloudMap.value = clouds.far;
    return () => {
      cloudMap.value = before;
      clouds.dispose();
    };
  }, [clouds]);
  const dome = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null),
    turn = useRef(0);
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      day: { value: 1 },
      high: { value: 0 },
      cloud: { value: 0 },
      sun: { value: new T.Vector3(0, 1, 0) },
      zenith: skyHigh,
      middle: { value: new T.Color() },
      horizon: skyLow,
      sunTint: sunGlow,
      lit: cloudLit,
      half_: { value: new T.Color() },
      shade: cloudShade,
      far: { value: clouds.far },
      near: { value: clouds.near },
      grain,
    }),
    [clouds],
  );
  useFrame(({ camera, clock }) => {
    const u = dome.current?.material.uniforms;
    if (!u) return;
    u.day.value = climate.day;
    u.high.value = climate.high;
    u.cloud.value = climate.cloud;
    u.t.value = clock.elapsedTime;
    u.sun.value
      .set(570 * Math.sin(((climate.hour - 12) * Math.PI) / 12), 245 + 445 * climate.high, -280)
      .normalize();
    const key = colourScript(climate.hour),
      storm = stormSky(climate.day),
      veil = Math.min(1, Math.max(climate.rain, climate.mist * 0.85, climate.cloud * 0.6));
    const paint = (name: string, clear: string, grey: string) =>
      screenColour(u[name].value.set(clear).lerp(cover.set(grey), veil));
    paint("zenith", key.zenith, storm.zenith);
    paint("middle", key.sky, storm.sky);
    paint("horizon", key.horizon, storm.horizon);
    paint("lit", key.cloudLit, storm.horizon);
    paint("half_", key.cloudHalf, storm.sky);
    paint("shade", key.cloudShade, storm.zenith);
    screenColour(u.sunTint.value.set(key.sun));
    dome.current!.position.copy(camera.position);
    // The sky turns with the bent city, so towers and clouds stay lined up.
    dome.current!.rotation.y = turn.current;
    turn.current = bendTurn();
  });
  // Drawn after solid objects, at the far plane, so hidden sky costs nothing.
  return (
    <mesh ref={dome} renderOrder={1000} frustumCulled={false}>
      <sphereGeometry args={[radius, 40, 32]} />
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        side={T.BackSide}
        vertexShader="varying vec3 ray;void main(){ray=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}"
        fragmentShader={fragment}
      />
    </mesh>
  );
}
