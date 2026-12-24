import * as T from "three";
import { BEND_GLSL, bendState } from "./bend";
import { SPAN } from "./Cumulus";
import { cloudLit, cloudMap, cloudShade, daylight, grain, rainfall, seconds, skyHigh, skyLow, sunGlow, sunVector, wet } from "./Surfaces";

// One recipe for every body of water: clear turquoise over a pale bed, deep blue
// further out, the painted sky and its clouds mirrored on top, dancing light on
// the bottom and a soft double line of foam at the shore.
// Geometry needs world-space positions and a depthM attribute (depth in units).

export const waterUniforms = { grain, wet, rainfall, seconds, daylight, sunVector, skyLow, skyHigh, sunGlow, cloudMap, cloudLit, cloudShade, bendState };

const vertex = BEND_GLSL + `attribute float depthM;varying float d;varying vec3 world;uniform float seconds;
void main(){
  world=position;d=depthM;
  float sheltered=max(1.-smoothstep(180.,360.,length(position.xz-vec2(1660.,-840.))),step(.4,position.y)*.75);
  world.y+=smoothstep(0.,5.,d)*mix(1.,.3,sheltered)*(.17*sin(position.x*.075+seconds*1.1)+.11*sin(position.z*.145-seconds*1.45));
  gl_Position=projectionMatrix*viewMatrix*vec4(bendWorld(world),1.);
}`;

const fragment = `varying vec3 world;varying float d;
uniform float seconds,wet,rainfall,daylight,inkWater;
uniform sampler2D heights,grain,cloudMap;
uniform vec3 sunVector,veil,skyLow,skyHigh,sunGlow,cloudLit,cloudShade;
uniform vec2 visibility;
// The painted sky as seen in a mirror.
vec3 mirror(vec3 ray){
  float h=max(ray.y,0.);
  vec3 sky=mix(skyLow,skyHigh,smoothstep(.0,.55,h));
  vec2 uv=vec2(atan(ray.x,ray.z)/3.14159265+.5+seconds*.00009,(degrees(asin(clamp(h,0.,1.)))-(${SPAN.low}.))/${SPAN.high - SPAN.low}.);
  vec4 c=textureLod(cloudMap,uv,0.);
  float tone=smoothstep(.30,.72,(c.g*2.-1.)*.4+.36+.34*c.b);
  return mix(sky,mix(cloudShade,cloudLit,tone),c.a*step(uv.y,1.)*.82);
}
void main(){
  vec3 V=normalize(cameraPosition-world);
  float dist=distance(cameraPosition,world);
  vec2 q=world.xz;
  float isLake=step(.4,world.y),isMarina=1.-smoothstep(180.,360.,length(q-vec2(1660.,-840.)));
  float calm=mix(1.,.45,max(isMarina,isLake*.8));
  float t=seconds;

  // Slow swell, then two drifting sets of small ripples.
  float wave=(.45*sin(q.x*.078+q.y*.14+t*.95)+.32*sin(q.y*.21+sin(q.x*.09)-t*1.15))*calm;
  vec2 r1=vec2(texture2D(grain,q*.021+vec2(t*.0060,t*.0030)).a,texture2D(grain,q*.021+vec2(.37,t*.0052)).a)-.5;
  vec2 r2=vec2(texture2D(grain,q*.067+vec2(-t*.0110,t*.0060)).a,texture2D(grain,q*.067+vec2(.61,-t*.0090)).a)-.5;
  float close=1.-smoothstep(40.,420.,dist);
  vec2 ripple=(r1*.8+r2*.55*close)*calm;
  if(rainfall>.02&&dist<90.){
    vec2 at=q*.9,cell=fract(at)-.5;
    float phase=fract(t*1.7+texture2D(grain,(floor(at)+.5)/256.).b),ring=length(cell)-.45*phase;
    ripple+=rainfall*cell*1.6*(1.-phase)*exp(-900.*ring*ring);
  }
  vec3 N=normalize(vec3(ripple.x*.20+.02*wave,1.,ripple.y*.20));

  // Water colour by depth: pale sand, turquoise, then blue.
  float depth=max(0.,d+wave*.3);
  vec3 bed=mix(vec3(.62,.66,.46),vec3(.42,.60,.42),isLake);
  vec3 shallow=mix(vec3(.13,.60,.60),vec3(.12,.56,.50),isLake);
  vec3 middle=mix(vec3(.035,.34,.50),vec3(.040,.32,.40),isLake);
  vec3 deep=mix(vec3(.016,.150,.36),vec3(.020,.155,.27),isLake);
  float bedSeen=exp(-depth*.85);
  vec3 base=mix(shallow,middle,smoothstep(1.2,9.,depth));
  base=mix(base,deep,smoothstep(7.,34.,depth));
  base=mix(base,bed*vec3(.80,1.02,.96),bedSeen*.62);
  // Broad soft patches, as if clouds and weed changed the tint.
  base*=.90+.34*(texture2D(grain,q*.0045+t*.0002).a);
  // Light dancing on the bottom.
  vec2 bend=q*.045+ripple*.10;
  float web=abs(texture2D(grain,bend+t*vec2(.0070,.0040)).a-texture2D(grain,bend*1.31-t*vec2(.0055,-.0045)+.37).a);
  float net=1.-smoothstep(.006,.034+1.4*fwidth(web),web);
  base+=vec3(.30,.44,.36)*net*(1.-smoothstep(1.,11.,depth))*(1.-smoothstep(60.,240.,dist))*daylight;

  vec3 light=mix(vec3(.10,.17,.34),mix(vec3(1.),sunGlow*.9,.30),daylight);
  base*=light;

  // Mirror. Hills and buildings darken the reflection where they stand.
  vec3 ray=reflect(-V,N);ray.y=abs(ray.y);
  vec3 seen=mirror(ray);
  for(int i=1;i<=10;i++){
    float f=float(i);vec3 p=world+ray*(12.+f*f*12.);
    float h=texture2D(heights,p.xz/8192.+.5).r*1024.-128.;
    if(h>p.y+2.){seen=mix(seen,mix(vec3(.05,.17,.15),mix(skyLow,skyHigh,.76)*vec3(.24,.50,.66),smoothstep(30.,300.,h))*mix(.3,1.,daylight),.72);break;}
  }
  float NoV=clamp(dot(V,N),0.,1.);
  float gloss=clamp(.06+.84*pow(1.-NoV,3.6),0.,.74)*mix(1.,.8,wet);
  vec3 col=mix(base,seen*vec3(.90,.98,1.02),gloss);

  // Drawn ripples: thin pale curves that open and close.
  vec2 flow=q*.017+ripple*.06;
  float gap=abs(texture2D(grain,flow+vec2(t*.0045,t*.0030)).a-texture2D(grain,flow*1.27+vec2(-t*.0040,t*.0024)+.37).a);
  float curve=1.-smoothstep(.006,.013+fwidth(gap)*1.4,gap);
  col=mix(col,mix(seen,vec3(1.)*light,.35),curve*(1.-smoothstep(30.,170.,dist))*.17);

  // Sparkles in the path of the sun.
  float path=pow(max(0.,dot(ray,normalize(sunVector))),28.);
  float spark=texture2D(grain,q*.11+vec2(t*.013,-t*.010)).b*texture2D(grain,q*.27+vec2(-t*.021,t*.017)).b;
  col+=sunGlow*(path*.20+smoothstep(.30,.56,path*(.20+1.5*spark))*(1.-smoothstep(160.,900.,dist))*1.3)*(1.-wet*.7);

  // Shore: one soft edge that breathes, one thin line riding in behind it.
  float froth=texture2D(grain,q*.055+vec2(t*.006,-t*.004)).a,lap=.5+.5*sin(t*.55+froth*6.+q.x*.02);
  float edge=1.-smoothstep(.26,.40,depth*.60+froth*.42-.12*lap);
  float line=(1.-smoothstep(.06,.16,abs(depth-1.-.85*lap+froth*.9)))*smoothstep(.38,.52,froth)*(1.-lap*.8)*(1.-smoothstep(70.,240.,dist));
  col=mix(col,vec3(.96,1.,1.)*light,clamp(edge*.80+line*.66*(1.-.6*isMarina),0.,.9));

  col=mix(col,veil,smoothstep(visibility.x,visibility.y,1./gl_FragCoord.w));
  gl_FragColor=vec4(col,min(1.,mix(.74,1.,smoothstep(0.,2.6,depth))+.3*edge));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function waterMaterial(heights: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: {
      ...waterUniforms,
      heights: { value: heights },
      veil: { value: new T.Color() },
      visibility: { value: new T.Vector2(4250, 10000) },
      inkWater: { value: 0 },
    },
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    // Clears the ink mark, so stones under the surface get no outline.
    blending: T.CustomBlending,
    blendSrc: T.SrcAlphaFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.ZeroFactor,
  });
}

/** A still pond: an ellipse of water in world space, deeper towards the middle. */
export function pondGeometry(x: number, y: number, z: number, rx: number, rz: number, deepest: number) {
  const pos: number[] = [],
    depth: number[] = [],
    index: number[] = [];
  const rings = 7,
    sides = 72;
  for (let r = 0; r <= rings; r++)
    for (let s = 0; s <= sides; s++) {
      const a = (s / sides) * Math.PI * 2,
        f = r / rings;
      pos.push(x + Math.cos(a) * rx * f, y, z + Math.sin(a) * rz * f);
      depth.push(deepest * Math.pow(1 - f, 0.8) + 0.02);
      if (r && s) {
        const k = r * (sides + 1) + s,
          b = k - sides - 1;
        index.push(b - 1, k, k - 1, b - 1, b, k);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("depthM", new T.Float32BufferAttribute(depth, 1));
  g.setIndex(index);
  g.computeBoundingSphere();
  return g;
}
