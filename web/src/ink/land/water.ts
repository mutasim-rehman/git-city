import * as T from "three";
import { inked } from "../language";
import { ink3 } from "./rock";
import { FALLS } from "./falls";

/**
 * Sea, lake and rivers, drawn like the rest of the book: a few flat tones cut by
 * wandering edges, dark broken reflections under the hills, short strokes that
 * open and close, and white rings round every shore and quay.
 * Geometry needs world positions and a `shore` attribute: depth of the water and
 * distance from the quay wall.
 */
const WATER = /* glsl */ `
uniform sampler2D seaMap;
varying vec2 vShore;
float seaRand(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float seaCut(float v,float at,float e){return smoothstep(at-e,at+e,v);}
vec3 inkDraw(vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float facing,float open,float away){
  vec2 q=inkSite.xz;
  float t=inkAir.z,night=inkAir.x,wet=inkAir.y,lake=step(10.,inkSite.y),low=clamp(V.y,0.,1.),air=smoothstep(.12,.62,low),px=length(fwidth(q))*.6+1e-4;
  // The strokes keep their size on the page: every doubling of distance uses a pattern twice as large.
  float o=log2(max(away,16.)/clamp(sqrt(low*2.2),.20,1.)),f=floor(o),k=smoothstep(.2,.8,o-f),s=3.6*exp2(-f);
  vec2 q1=q+vec2(t*.55,t*.30),q2=q.yx+vec2(-t*.42,t*.36);
  float a=mix(texture2D(inkNoise,q1*s).a,texture2D(inkNoise,q1*s*.5).a,k),b=mix(texture2D(inkNoise,q2*s).a,texture2D(inkNoise,q2*s*.5).a,k);
  float w=(a+b)*.5,e=clamp(fwidth(w)*.7,.002,.05);
  // Wind marks the water in places. The rest lies calm.
  float gust=texture2D(inkNoise,q*.0019+vec2(t*.0006,0.)).a-.54,windy=smoothstep(-.035,.055,gust+(a-.54)*.10);

  // Paint by depth, in three steps with a loose edge. Seen from above it is deep teal, along the surface it is blue.
  float deepness=vShore.x+(a-.54)*(2.+vShore.x*.9)+gust*9.,de=fwidth(deepness)*.6+.05;
  vec3 shallow=mix(${ink3("#5fb0a8")},${ink3("#4f9f9a")},air),middle=mix(${ink3("#4f93b4")},${ink3("#1c7f95")},air),deep=mix(${ink3("#4384a8")},${ink3("#0c6885")},air);
  vec3 base=mix(mix(shallow,middle,seaCut(deepness,1.7,de)),deep,seaCut(deepness,9.5,de));
  float patch_=gust+(b-.54)*.05;
  base*=1.-.085*seaCut(patch_,.020,.003);
  vec3 sun=inkSun*mix(.62,1.,open),dark=mix(${ink3("#23556b")},${ink3("#0b4b63")},air)*mix(inkShade*1.25,inkSun,.62);
  vec3 col=base*sun;

  // What the water mirrors. Its ripples tear the edges of a reflection into bars.
  vec3 tip=normalize(vec3((a-.54)*.62,1.,(b-.54)*.62)),R=reflect(-V,tip);R.y=abs(R.y)+.012;
  float hit=0.;
  if(low<.62){
    for(int i=1;i<=9;i++){
      float g=float(i);vec3 p=vec3(q.x,inkSite.y,q.y)+R*(10.+g*g*13.);
      float h=texture2D(seaMap,p.xz/8192.+.5+1./1024.).r*1020.-128.;
      if(h>p.y+2.){hit=1.;break;}
    }
  }
  // Far water takes on the light of the sky.
  float graze=1.-low,pale=graze*graze;pale*=pale;
  vec3 sky=mix(${ink3("#a4cde2")}*inkSun,mix(inkLow,inkMid,.5),.24+.30*night);
  col=mix(col,sky,pale*.62*(1.-hit));
  col=mix(col,dark,hit*(.22+.46*graze));

  // Strokes: a light one on the back of a ripple, a dark one in its hollow. Fewer from the air.
  float seen=(1.-smoothstep(1300.,2600.,away))*mix(1.,.36,air),light=seaCut(w,mix(.680,.618,windy)+.02*hit+.046*air,e),shade=1.-seaCut(w,mix(.404,.466,windy)-.052*air,e);
  col=mix(col,mix(sky,${ink3("#e6f1f2")}*sun,.45),light*seen*(.62-.22*hit));
  col=mix(col,mix(col,dark,.78),shade*seen);
  // Small dashes close to the viewer.
  float near=1.-smoothstep(60.,240.,away),d1=texture2D(inkNoise,q1*s*vec2(2.6,2.6)+.37).a;
  col=mix(col,mix(dark,inkInk,.22),(1.-seaCut(d1,.392,fwidth(d1)*.7+.003))*near*.72*mix(.35,1.,windy)*seen);

  // After dark the sea goes to ink.
  col*=mix(vec3(1.),vec3(.50,.58,.62),night);

  // The sun leaves a path of cut sparks.
  vec3 half_=normalize(V+L);
  vec3 chop=normalize(vec3((a-.54)*1.5+(d1-.54)*.7,1.,(b-.54)*1.5));
  float glint=dot(chop,half_),ge=fwidth(glint)*.5+.0004;
  col=mix(col,inkSun*vec3(1.,.93,.78)*mix(1.,1.5,night),smoothstep(.9925-ge,.9925+ge,glint)*open*(1.-wet)*mix(.92,.75,night)*step(.2,L.y+1.));

  // White rings where the water meets a shore or a quay.
  vec3 foam=${ink3("#f6f0e2")}*mix(inkSun,inkShade*1.5,.24+.3*(1.-open));
  float n=texture2D(inkNoise,q*.043+vec2(t*.008,-t*.006)).a-.5-.04,lap=.5+.5*sin(t*.62+n*13.+q.x*.021+q.y*.017);
  for(int i=0;i<2;i++){
    float d=i==0?vShore.x*1.25:vShore.y,dp=fwidth(d)+1e-4,sl=1.-smoothstep(700.,2600.,away)*.35;
    if(d<-.6||d>16.+dp*8.)continue;
    float edge=d-(.55+n*1.6+.30*lap);
    float ring=1.-smoothstep(-dp*.5,dp*.5,edge-dp*.9);
    float second=(1.-smoothstep(dp*.35,dp*.9,abs(d-(2.6+.9*lap+n*5.))-.10))*step(-.035,n);
    float third=(1.-smoothstep(dp*.35,dp*.9,abs(d-(5.6+1.2*lap+n*9.))-.07))*step(.012,n);
    col=mix(col,foam,max(ring,max(second*.8,third*.5))*sl);
  }
  // Froth and spreading rings under the waterfall.
  vec2 pool=(q-vec2(${FALLS.x.toFixed(1)},${(FALLS.z + 6).toFixed(1)}))*vec2(.74,1.);float r=length(pool);
  if(lake>.5&&r<170.){
    float m=texture2D(inkNoise,q*.021+vec2(0.,-t*.030)).a-.54,near=1.-smoothstep(8.,60.,r+m*70.);
    float arcs=fract(r*.062-t*.20+m*1.5),ae=fwidth(r*.062+m*1.5);
    float ringed=(1.-smoothstep(.07,.07+ae,abs(arcs-.5)-.05*(1.-r/170.)))*step(-.03-.05*(1.-r/90.),n)*(1.-smoothstep(110.,168.,r));
    col=mix(col,foam*mix(1.,.90,seaCut(m,.03,.01)),max(seaCut(near+n*.8,.52,.02),ringed*.85));
  }
  // Lamps along the water stand in it as broken bars of their own colour.
  if(inkLamp.r>.05&&away<900.){
    float slope=max(R.y,.035);
    for(int i=0;i<3;i++){
      vec4 m=inkPoolAt(q+R.xz*min((i==0?5.:i==1?8.:13.)/slope,220.));
      float most=max(m.r,max(m.g,m.b)),bar=smoothstep(.30,.36,most+(a-.54)*.5+(d1-.54)*.3);
      col=mix(col,m.rgb/max(most,.004)*vec3(.98,.80,.62)*min(1.,inkLamp.r*.5),bar*(.85-.2*float(i))*(1.-smoothstep(500.,900.,away)));
    }
  }
  // Rain leaves small rings that open and fade.
  if(wet>.02&&px<.12){
    vec2 g=q/1.9+floor(t*1.5)*vec2(.37,.61),c=floor(g),h=vec2(seaRand(c),seaRand(c+5.));float age=fract(t*1.5+h.x),l=length(fract(g)-.25-.5*h)*1.9;
    col=mix(col,foam,(1.-smoothstep(px*.4,px*1.3,abs(l-age*.6)-.02))*(1.-age)*step(.25,h.y)*wet*.8*(1.-smoothstep(.04,.12,px)));
  }
  return col;
}
`;

export function water(heights: T.Texture) {
  const m = inked(new T.MeshLambertMaterial(), { true: true, line: 0 });
  m.defines!.INK_DRAW = "";
  m.onBeforeCompile = (shader) => {
    shader.uniforms.seaMap = { value: heights };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 shore;varying vec2 vShore;")
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal=vec3(0.,1.,0.);")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvShore=shore;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <dithering_pars_fragment>", "#include <dithering_pars_fragment>\n" + WATER)
      .replace("#include <color_fragment>", "#include <color_fragment>\ninkBase=vec3(.12,.30,.36);inkLine=0.;inkMirror=2.;");
  };
  m.customProgramCacheKey = () => "ink-sea";
  return m;
}
