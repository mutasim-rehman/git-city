import * as T from "three";
import { inked } from "@/ink/language";
import { CREASE, RIM } from "@/ink/build/creases";
import { coachSheet } from "./livery";
import { cabinSheet } from "./cabinSheet";

/**
 * How the inside of the car is drawn. One material and one call for everything the
 * driver sees: leather, chrome, dials, hands, pompoms. Sun comes in through the real
 * openings, so hard patches of light slide over the dashboard as the car turns.
 * After dark the dials light the wheel and the hands.
 */

/** What moves. The number is the role a part carries in `hub.w`, see cabinShapes.ts. */
export const MOVE = { WHEEL: 1, SPEED: 2, ENGINE: 3, MIRROR: 4, FRINGE: 5, NOD: 6, WIPER_NEAR: 7, WIPER_FAR: 8 } as const;
/** Extra materials that only exist in here. They continue the list in automotiveMaterials.ts. */
export const IN = { MIRROR: 14, SLEEVE: 15, SKIN: 16, NEEDLE: 17, WOOD: 18, WOOL: 19, BEAD: 20 } as const;

export const cabin = {
  /** Axis times angle for each role. */
  cabinMove: { value: Array.from({ length: 9 }, () => new T.Vector3()) },
  /** Way to the sun as the car sees it. */
  cabinSun: { value: new T.Vector3(0, 1, 0) },
  /** The windscreen: foot z, header z, belt height, roof height. */
  cabinGlass: { value: new T.Vector4(-2, -1, 1.6, 3) },
  /** Half width at the belt, z of the rear header, z of the pillar between the doors. */
  cabinWide: { value: new T.Vector3(2, 1, 0) },
  /** Middle of the dials, and how brightly they shine. */
  cabinLamp: { value: new T.Vector4(0, 0, 0, 0) },
  driverTop: { value: new T.Color("#c9402f") },
  driverSkin: { value: new T.Color("#b57a52") },
};

const VERTEX = /* glsl */ `
attribute float part;
attribute vec3 rim;
attribute vec4 hub;
varying vec3 vBody,vOwn,vFace,vRim;
varying float vPart;
varying vec2 vArt;
uniform vec3 cabinMove[9];
uniform vec3 inkToSun;
uniform vec4 cabinGlass;
vec3 cabinTurn(vec3 p,vec3 m){
  float a=length(m);
  if(a<1e-4)return p;
  vec3 k=m/a;float c=cos(a),s=sin(a);
  return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);
}
// The part of hub.w behind the point says how strongly a corner follows. A sleeve follows less and less.
vec3 cabinWay(){
  float role=floor(hub.w+.002),k=hub.w-role;k=k<.004?1.:k/.98;
  if(role==5.)k*=.7+.6*fract(sin(hub.x*91.7)*437.5);
  return cabinMove[int(role)]*k;
}
`;

const FRAGMENT = /* glsl */ `
varying vec3 vBody,vOwn,vFace,vRim;
varying float vPart;
varying vec2 vArt;
uniform sampler2D coachArt,cabinArt;
uniform vec3 cabinSun,cabinWide,driverTop,driverSkin;
uniform vec4 cabinGlass,cabinLamp;
int cabinPart=0;
float cabinGlow=0.;
${CREASE}
float cabinBand(float x,float a,float b){float w=fwidth(x)*.75+1e-4;return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
// 1 where the sun finds its way in through the windscreen or a side window.
float cabinOpen(vec3 p){
  vec3 l=cabinSun;
  if(l.y<.02)l.y=.02;
  float F=cabinGlass.x,H=cabinGlass.y,B=cabinGlass.z,R=cabinGlass.w,W=cabinWide.x,sum=0.;
  if(p.z<F+.01)return 1.;
  vec3 n=vec3(0.,H-F,B-R);
  float d=dot(l,n);
  if(d>1e-3){
    vec3 q=p+l*max(0.,dot(vec3(0.,B,F)-p,n)/d);
    float t=(q.y-B)/(R-B);
    sum=cabinBand(t,-.12,.80)*cabinBand(q.x/(W*mix(.84,.64,t)),-1.,1.);
  }
  float s=l.x<0.?-1.:1.,k=(s*W*.80-p.x)/(abs(l.x)<1e-3?s*1e-3:l.x);
  vec3 q=p+l*max(k,0.);
  float t=(q.y-B)/(R-B),front=mix(F+.15,H+.05,t);
  sum+=cabinBand(t,.04,.86)*max(cabinBand(q.z,front,cabinWide.z-.11),cabinBand(q.z,cabinWide.z+.11,cabinWide.y));
  return min(sum,1.);
}
vec3 inkShine(vec3 col,vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float lit,float open,float fray,float black){
  int p=cabinPart;
  float night=inkAir.x,dark=max(night,inkAir.y*.5);
  vec3 R=reflect(-V,N),sky=mix(inkLow,inkTop,smoothstep(.1,.9,R.y));
  float edge=1.-clamp(dot(N,V),0.,1.),line=inkCrease(vRim,.0040+.004*fray);
  vec3 own=gl_FrontFacing?vFace:-vFace;
  if(p!=6&&p!=14&&p!=12){
    // Under a roof the light comes from the windows, so round things still turn from light to dark in clean steps.
    float turn=dot(own,vec3(-.42,.86,.29))+fray*.12,w=clamp(fwidth(turn)*.7,.004,.08);
    col*=mix(.80+.22*smoothstep(-.02-w,-.02+w,turn)+.30*smoothstep(.52-w,.52+w,turn),1.,lit*.7)*(1.-.12*night);
  }
  // Light of the dials, in two flat steps.
  vec3 to=cabinLamp.xyz-vBody;float far=length(to);
  float reach=(1.-far/1.45)*(.45+.55*clamp(dot(own,to)/max(far,.01)*.9+.4,0.,1.))+fray*.08;
  col+=paint*vec3(1.,.60,.26)*cabinLamp.w*(.20*smoothstep(.28,.31,reach)+.38*smoothstep(.50,.53,reach));
  if(p==4||p==8||p==3){
    // Vinyl and leather: one flat sheen where the sky lies on them.
    float sheen=smoothstep(.50,.53,R.y+fray*.10)*smoothstep(.45,.75,edge);
    col=mix(col,sky*.8,sheen*(p==4?.16:.11)*(1.-black));
  }else if(p<=2){
    col=mix(col,sky,smoothstep(.34,.36,R.y+fray*.06)*(.10+.34*edge*edge));
  }else if(p==5||p==6){
    // Bright metal: pale sky, a black band, warm light from below.
    float h=R.y+fray*.04;
    vec3 metal=mix(mix(inkInk*1.4,paint*.9+inkBounce*.25,smoothstep(-.40,-.37,h)),sky*1.05+.05,smoothstep(.10,.13,h));
    metal=mix(metal,vec3(1.,.96,.88)*(1.-night*.55),cabinBand(h,.44,.62)*.75);
    col=mix(col,metal*mix(vec3(1.),paint*1.3+.1,p==5?.65:.25),p==5?.55:.82);
    col+=vec3(1.,.55,.2)*cabinLamp.w*smoothstep(.42,.46,reach)*.18;
  }else if(p==14){
    // The street behind, as three flat bands: sky, a row of houses, the road.
    float h=vArt.y+.02*fray,a=vArt.x*7.+inkSite.x*.013+inkSite.z*.013,roof=.44+.22*fract(sin(floor(a)*31.7)*91.3);
    vec3 town=mix(inkShade*.55+inkInk*.5,inkSun*vec3(.52,.27,.17),step(.45,fract(sin(floor(a)*7.7)*53.1))*(1.-night)*.7);
    town+=vec3(1.05,.62,.2)*dark*step(.5,fract(sin(floor(a*4.)*12.9)*43.7))*cabinBand(h,.34,.46);
    col=mix(mix(inkBounce*.42+inkInk*.6,town,smoothstep(.27,.28,h)),mix(inkLow,inkTop,.35)*(1.-.45*night),smoothstep(roof,roof+.01,h));
    col=mix(col,sky*1.1,cabinBand(vArt.x*.9+vArt.y*.35,.18,.25)*.45);
  }else if(p==12&&cabinGlow>0.){
    col*=1.18;
    vec3 hot=paint*vec3(1.30,1.02,.62)*1.25;
    col=mix(col,hot,cabinGlow*max(cabinLamp.w,.12));
  }else if(p==17){
    col=mix(col,vec3(1.30,.30,.08),max(cabinLamp.w,.25));
  }else if(p==16){
    col=mix(col,paint*vec3(1.25,.95,.80),smoothstep(.62,.80,edge)*lit*.5);
  }
  return mix(col,inkInk,line*.86);
}
`;

const DRESS = /* glsl */ `
{
  int part=int(vPart+.5);part-=(part/32)*32;
  cabinPart=part;
  vec3 a=abs(vFace),c=diffuseColor.rgb;
  inkOwn=a.y>max(a.x,a.z)?vOwn.xz:a.x>a.z?vOwn.zy:vOwn.xy;
  if(part==12){
    // Pictures from the paint shop, or from the sheet of dials. The dials shine after dark.
    vec4 t=vArt.x>1.5?texture2D(cabinArt,vec2(vArt.x-2.,fract(vArt.y))):texture2D(coachArt,vArt);
    if(vArt.x>1.5&&t.a<.5)discard;
    c=t.rgb;cabinGlow=vArt.y>1.5?1.:0.;
  }else if(part==15)c=driverTop*c;
  else if(part==16)c=driverSkin*c;
  else if(part==18){
    float g=texture2D(inkNoise,vec2(vOwn.x*.10,vOwn.y*1.3+vOwn.z*.9)).a+.25*sin(vOwn.x*2.1);
    c=mix(c,c*vec3(.46,.36,.32),cabinBand(fract(g*6.),.0,.34)*.8);
  }else if(part==9){
    // Woven cloth: a fine rib.
    c*=1.-.16*step(.5,fract(inkOwn.x*22.))*(1.-smoothstep(.2,.5,fwidth(inkOwn.x*22.)));
  }
  diffuseColor.rgb=c;
  inkBase=part==12?vec3(.35):c;
  inkLine=part==12?1.:2.;
  inkPen=part==12||part==14||part==6?0.:part==20?0.:part==16||part==19?.3:.8;
  inkOpen=cabinOpen(vBody);
  // The footwell and the corners under the seats fill with ink.
  inkOcc=.75*(1.-smoothstep(cabinGlass.z-1.05,cabinGlass.z-.30,vBody.y))*step(cabinGlass.x+.02,vBody.z);
}
`;

let drawn: T.MeshLambertMaterial | null = null;
/** There is only one driver, so there is only one of these. */
export function cabinMaterial() {
  if (drawn) return drawn;
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  inked(m, { moves: true, own: true, line: 2 });
  m.defines = { ...m.defines, BEND_RIGID: "", INK_SHINE: "" };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, cabin, { coachArt: { value: coachSheet() }, cabinArt: { value: cabinSheet() } });
    shader.vertexShader = VERTEX + shader.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  vec3 way=vec3(0.);
  if(hub.w>.5){way=cabinWay();objectNormal=cabinTurn(objectNormal,way);}
  vFace=objectNormal;vOwn=position;vPart=part;vRim=rim*${RIM};vArt=uv;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
  if(hub.w>.5)transformed=hub.xyz+cabinTurn(transformed-hub.xyz,way);
  vBody=transformed;`)
      // The seat you sit in is never bent with the city: it is where the eye is.
      .replace("#include <project_vertex>", `#include <project_vertex>
  mvPosition=modelViewMatrix*vec4(transformed,1.);
  gl_Position=projectionMatrix*mvPosition;`)
      // Ask for shadow above the roof, so houses and trees darken the cabin and the car itself does not.
      .replace("#include <shadowmap_vertex>", `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  {
    vec4 seat_=modelMatrix*vec4(transformed,1.);
    seat_.xyz+=inkToSun*min(9.,(cabinGlass.w+.5-transformed.y)/max(inkToSun.y,.2));
    vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*seat_;
  }
#endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", FRAGMENT + "void main() {")
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + DRESS);
  };
  m.customProgramCacheKey = () => "cabin-1";
  return (drawn = m);
}

/** Rain on the windscreen. The wipers leave two clean fans. */
export const drops = {
  rain: { value: 0 },
  clock: { value: 0 },
  /** Angle of the blades, and which way they move. */
  blade: { value: new T.Vector2() },
  /** Where the blades turn, on the glass: near one x, far one x, foot, length. */
  fans: { value: new T.Vector4() },
  air: { value: new T.Vector2() },
};
let pane: T.ShaderMaterial | null = null;
export function dropsMaterial() {
  return (pane ??= new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: drops,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: /* glsl */ `
varying vec2 v;uniform float rain,clock;uniform vec2 blade,air;uniform vec4 fans;
float chance(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
// How long ago a blade passed here, 1 for never.
float wiped(float x0){
  vec2 d=v-vec2(x0,fans.z);float r=length(d);
  if(r>fans.w||d.y<0.||r<.18)return 1.;
  float a=atan(d.y,-d.x),gap=blade.y>0.?blade.x-a:a-blade.x;
  return gap>0.?clamp(gap*.42,.0,1.):.85;
}
void main(){
  if(rain<.02)discard;
  float dry=min(wiped(fans.x),wiped(fans.y)),mark=0.,ink=0.;
  for(int i=0;i<2;i++){
    float k=float(i),cell=mix(.085,.040,k),slide=k<.5?clock*.10:0.;
    vec2 q=v/cell;q.x+=k*3.7;float col=floor(q.x);
    q.y+=slide/cell*(.4+chance(vec2(col,k)));
    vec2 c=vec2(col,floor(q.y));
    float id=chance(c+k*17.),life=fract(clock*(.10+.16*id)+id*9.);
    if(id>rain*.62*mix(.04,1.,dry))continue;
    vec2 at=fract(q)-.5-.5*(vec2(chance(c+3.),chance(c+9.))-.5);
    float size=(.07+.13*fract(id*57.))*smoothstep(0.,.08,life)*mix(.5,1.,dry);
    at.y*=k<.5?.62:.9;if(at.y>0.)at.x*=1.+at.y*1.6;
    float d=length(at),w=fwidth(d)*.8;
    ink=max(ink,1.-smoothstep(size-w,size+w,d));
    mark=max(mark,(1.-smoothstep(size*.72-w,size*.72+w,length(at+vec2(.02,-.03))))*.85);
  }
  if(ink<.02)discard;
  gl_FragColor=vec4(mix(vec3(.02,.03,.06),mix(vec3(.70,.80,.88),vec3(.34,.46,.62),air.x),mark),ink*mix(.62,.50,mark));
}`,
  }));
}
