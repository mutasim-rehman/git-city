import * as T from "three";
import { BEND_GLSL, bendState } from "@/components/city/bend";
import { INK_PARS, inked, inkUniforms } from "@/ink/language";
import { CREASE, RIM } from "@/ink/build/creases";
import { cabin } from "./cabinInk";
import { bodyShadow } from "./coachInk";
import { BUBBLE, TURNS } from "./kestrelShapes";
import { kestrelSheet } from "./kestrelSheet";
import { coachSheet } from "./livery";

/**
 * How the helicopter is drawn. The whole machine is one call, its glass a second one.
 * The cockpit is one more. A spinning rotor is never a grey disc: the blades break up
 * into dry strokes, and a few arcs of ink turn in their place.
 */

const VERTEX = /* glsl */ `
attribute float part;
attribute vec3 rim;
attribute vec4 hub;
varying vec3 vBody,vOwn,vFace,vRim;
varying float vPart;
varying vec2 vArt;
uniform vec3 kesMove[${TURNS}];
uniform vec4 kesFlight; // how fast the blades run 0 to 1, flash of the strobe, landing lamp, 1 inside the cockpit
vec3 kesTurn(vec3 p,vec3 m){
  float a=length(m);
  if(a<1e-4)return p;
  vec3 k=m/a;float c=cos(a),s=sin(a);
  return p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);
}
// The part of hub.w behind the point says how strongly a corner follows. A sleeve follows less and less.
vec3 kesWay(){
  float role=floor(hub.w+.002),k=hub.w-role;k=k<.004?1.:k/.98;
  if(role==2.||role==13.)k*=.6+.8*fract(sin(hub.x*31.7+hub.z*91.7)*437.5);
  return kesMove[int(role)]*k;
}
`;

const PARS = /* glsl */ `
varying vec3 vBody,vOwn,vFace,vRim;
varying float vPart;
varying vec2 vArt;
uniform sampler2D coachArt,kesArt;
uniform vec4 kesFlight,kesLamp;
uniform vec3 driverTop,driverSkin;
int kesPart=0;
float kesGlow=0.,kesSee=1.;
const vec3 KES_AT=vec3(0.,${BUBBLE.y.toFixed(3)},${BUBBLE.z.toFixed(3)}),KES_BIG=vec3(${BUBBLE.side.toFixed(3)},${((BUBBLE.up + BUBBLE.down) / 2).toFixed(3)},${BUBBLE.ahead.toFixed(3)});
${CREASE}
float kesBand(float x,float a,float b){float w=fwidth(x)*.75+1e-4;return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
// Parts too thin or too soft for a pen line of their own. Their outline is enough.
bool kesQuiet(int p){return p==15||p==16||(p>=19&&p<=28)||p>=30;}
vec3 kesMetal(vec3 col,vec3 paint,vec3 R,float fray,float night,float much,float tint){
  float h=R.y+fray*.05;
  vec3 sky=mix(inkLow,inkTop,smoothstep(.1,.9,R.y));
  vec3 metal=mix(mix(inkInk*1.4,paint*.8+inkBounce*.3,smoothstep(-.40,-.37,h)),sky*1.05+.05,smoothstep(.06,.09,h));
  metal=mix(metal,vec3(1.,.96,.88)*(1.-night*.55),kesBand(h,.44,.62)*.75);
  return mix(col,metal*mix(vec3(1.),paint*1.3+.1,tint),much);
}
`;

/** Paint, bare metal and lamps on the outside. */
const OUTSIDE = /* glsl */ `
vec3 inkShine(vec3 col,vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float lit,float open,float fray,float black){
  int p=kesPart;
  float night=inkAir.x;
  vec3 R=reflect(-V,N),sky=mix(inkLow,inkTop,smoothstep(.1,.9,R.y));
  float edge=1.-clamp(abs(dot(N,V)),0.,1.),steep=edge*edge*edge,over=smoothstep(-.02,.02,R.y+fray*.06);
  float glint=smoothstep(.984,.989,dot(R,L)+fray*.008)*open*(1.-night*.75);
  float line=kesQuiet(p)?0.:inkCrease(vRim,.012+.010*fray);
  // Whatever stands inside the bubble takes a little light from the dials.
  vec3 q=(vBody-KES_AT)/KES_BIG;
  if(dot(q,q)<.80&&vBody.z<.3)col+=paint*vec3(1.,.60,.26)*max(night,inkOn*.7)*.30;
#ifdef KES_GLASS
  float along=dot(inkOwn,vec2(.80,.60)),slash=max(kesBand(fract(along*.62+.1),.18,.25),kesBand(fract(along*.62+.1),.30,.47));
  vec3 pale=mix(sky,vec3(.62,.86,.88)*sky,.5);
  col=mix(inkInk*.7+vec3(.01,.05,.06),pale,clamp(over*(.35+.6*steep)+slash*over*.8,0.,1.));
  col=mix(col,vec3(1.),glint);
  kesSee=clamp(.13+over*(.07+.55*steep)+slash*over*.26*(1.-night*.6)+glint,0.,.92);
  return col;
#endif
  if(p<=2){
    float g=p==0?1.:p==1?.55:.2;
    col=mix(col,sky,over*g*(.09+.55*steep)*(.45+.55*open));
    col=mix(col,col*.62+inkBounce*.12+inkInk*.14,(1.-over)*g*.45);
    col=mix(col,mix(paint*1.7+.16,vec3(1.,.97,.90),.6),glint*g*.85);
  }else if(p==5||p==6||p==31){
    col=kesMetal(col,paint,R,fray,night,p==5?.42:.78,p==5?.7:.35);
    col=mix(col,vec3(1.),glint*.9);
  }else if(p==7){
    col=mix(vec3(.02,.05,.065)+sky*.05,sky*vec3(.72,.92,.95),over*(.22+.5*steep));
    col=mix(col,vec3(1.),glint*.8);
  }else if(p==21||p==29){
    col=mix(col,sky,smoothstep(.62,.66,N.y+fray*.1)*.16*open);
  }else if(p==25){
    // The heat has painted the pipe: straw, purple, blue, then soot.
    float h=(vBody.z-2.14)/1.05+fray*.10;
    vec3 warm=mix(vec3(.52,.36,.20),vec3(.30,.13,.22),smoothstep(.20,.34,h));
    warm=mix(warm,vec3(.12,.17,.30),smoothstep(.48,.60,h));warm=mix(warm,vec3(.05,.045,.05),smoothstep(.82,.95,h));
    col=mix(col,warm*(inkShade*.6+inkSun*lit),.72);
    col=kesMetal(col,warm*2.,R,fray,night,.30,.7);
  }else if(p==22||p==23){
    vec3 hue=p==22?vec3(1.3,.13,.10):vec3(.16,1.15,.62);
    col=mix(hue*.35+sky*.08,hue*1.5,clamp(.25+inkOn+night,0.,1.));
  }else if(p==24){
    col=mix(vec3(.55,.52,.48)*(.3+.7*lit),vec3(4.,3.8,3.4),kesFlight.y);
  }else if(p==28){
    col=mix(mix(paint*.5,sky,.4+.4*steep),vec3(1.7,1.6,1.25),kesFlight.z);
  }
  return mix(col,inkInk,line*.86);
}
`;
const PAINTWORK = /* glsl */ `
if(kesFlight.w>.5)discard;
{
#ifdef KES_GLASS
  int part=7;
#else
  int part=int(vPart+.5);part-=(part/32)*32;
#endif
  kesPart=part;
  vec3 a=abs(vFace),c=diffuseColor.rgb;
  inkOwn=a.y>max(a.x,a.z)?vOwn.xz:a.x>a.z?vOwn.zy:vOwn.xy;
  if(part==12){
    vec4 t=vArt.x>1.5?texture2D(kesArt,vec2(vArt.x-2.,fract(vArt.y))):texture2D(coachArt,vArt);
    if(vArt.x>1.5&&t.a<.5)discard;
    c=t.rgb;
  }else if(part==15)c=driverTop*c;
  else if(part==16)c=driverSkin*c;
  else if(part==18){
    c*=1.-.28*kesBand(fract(inkOwn.x*7.),.0,.10);
  }else if(part==26){
    // Sacking: a coarse weave.
    c*=1.-.16*step(.5,fract(inkOwn.x*13.))-.12*step(.5,fract(inkOwn.y*13.));
  }else if(part==29&&kesFlight.x>.03){
    // A blade that gathers speed breaks up into dry strokes, and then it is gone.
    vec2 along=hub_.w>.5?vec2(length(vOwn.yz-hub_.yz)*.31,vOwn.x):vec2(length(vOwn.xz)*.05,atan(vOwn.x,vOwn.z)*3.);
    if(texture2D(inkNoise,along).a<.18+kesFlight.x*.80)discard;
  }
  // Boots and gravel take the paint off by the step, along the sill and under the skids.
  if(part<=2||part==12||part==21){
    float worn=exp(-1.5*length(vec3(abs(vOwn.x)-1.15,(vOwn.y-1.18)*1.6,vOwn.z+.45)))+.55*(1.-smoothstep(.02,.10,vOwn.y))+.35*exp(-3.*abs(vOwn.y-.60));
    float chip=texture2D(inkNoise,inkOwn*.41+.17).a*.55+texture2D(inkNoise,inkOwn*1.7).a*.45,t=.80-.26*clamp(worn,0.,1.);
    c=mix(c,vec3(.33,.31,.28),smoothstep(t,t+.012,chip)*.9);
    c=mix(c,inkInk,kesBand(chip,t-.012,t+.004)*.7);
  }
  diffuseColor.rgb=c;
  inkBase=part==7?vec3(.05):c;
  inkLine=part==12||part==21||part==29?1.:part==24?0.:2.;
  inkPen=part<=2||part==12?.6:part==26||part==30?.5:0.;
}
`;

/** The cockpit: sun falls in through the glass, and every frame throws its bar of shade. */
const INSIDE = /* glsl */ `
uniform vec3 kesSun;
uniform vec2 kesLevel; // roll and pitch, for the dial with sky and earth on it
float kesBar(float x,float at,float w){float s=clamp(fwidth(x)*.8,.05,3.);return 1.-smoothstep(w-s,w+s,abs(x-at));}
float kesOpen(vec3 p){
  vec3 l=kesSun,q=(p-KES_AT)/KES_BIG;
  if(l.y<.03)l.y=.03;
  if(dot(q.xy,q.xy)>1.02)return 1.;
  vec3 d=l/KES_BIG;
  // Out through the round front, or along the straight sides behind it.
  float A=dot(d,d),B=dot(q,d),C=dot(q,q)-1.,t=(-B+sqrt(max(B*B-A*C,0.)))/A;
  vec3 h=q+d*t;
  if(h.z>0.){A=dot(d.xy,d.xy);B=dot(q.xy,d.xy);C=dot(q.xy,q.xy)-1.;t=(-B+sqrt(max(B*B-A*C,0.)))/max(A,1e-4);h=q+d*t;}
  float high=degrees(asin(clamp(sign(h.y)*pow(abs(h.y),1.16),-1.,1.))),turn=h.z>0.?90.:degrees(atan(pow(abs(h.x),1.16),pow(max(-h.z,1e-4),1.16)));
  if(h.z*KES_BIG.z>${BUBBLE.back.toFixed(2)})return 0.;
  if(h.z>0.&&high>38.)return 0.;
  if(high<-18.&&turn>44.)return 0.;
  if(high<-52.)return 0.;
  float bar=max(kesBar(high,38.,2.),max(kesBar(high,-18.,2.),max(kesBar(turn,44.,2.4),h.z>-.02?kesBar(h.z,0.,.018):0.)));
  if(high>38.)bar=max(bar,kesBar(turn,0.,2.4));
  return 1.-bar;
}
vec3 inkShine(vec3 col,vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float lit,float open,float fray,float black){
  int p=kesPart;
  float night=inkAir.x;
  vec3 R=reflect(-V,N),sky=mix(inkLow,inkTop,smoothstep(.1,.9,R.y));
  float edge=1.-clamp(abs(dot(N,V)),0.,1.),line=kesQuiet(p)?0.:inkCrease(vRim,.0036+.0036*fray);
  vec3 own=gl_FrontFacing?vFace:-vFace;
  if(p!=6&&p!=31&&p!=12&&p!=27){
    // Light comes from all round. Round things still turn from light to dark in clean steps.
    float turn=dot(own,vec3(-.42,.86,.29))+fray*.12,w=clamp(fwidth(turn)*.7,.004,.08);
    // Evening sun must not turn teal paint grey: a part of the paint's own hue comes back.
    col=mix(col,paint*(dot(col,vec3(.3,.59,.11))/max(dot(paint,vec3(.3,.59,.11)),.02)),.55*lit*(1.-night));
    col*=mix(.84+.20*smoothstep(-.02-w,-.02+w,turn)+.24*smoothstep(.52-w,.52+w,turn),1.,lit*.7)*(1.-.10*night);
  }
  vec3 to=kesLamp.xyz-vBody;float far=length(to);
  float reach=(1.-far/1.7)*(.45+.55*clamp(dot(own,to)/max(far,.01)*.9+.4,0.,1.))+fray*.08;
  col+=paint*vec3(1.,.60,.26)*kesLamp.w*(.20*smoothstep(.26,.29,reach)+.38*smoothstep(.50,.53,reach));
  if(p==4||p==8||p==3){
    float sheen=smoothstep(.50,.53,R.y+fray*.10)*smoothstep(.45,.75,edge);
    col=mix(col,sky*.8,sheen*.13*(1.-black));
  }else if(p<=2){
    col=mix(col,sky,smoothstep(.30,.32,R.y+fray*.06)*(.02+.24*edge*edge));
  }else if(p==5||p==6||p==31){
    col=kesMetal(col,paint,R,fray,night,p==5?.5:.8,p==5?.65:.35);
    col+=vec3(1.,.55,.2)*kesLamp.w*smoothstep(.42,.46,reach)*.18;
  }else if(p==21){
    // Painted tube: one pale streak where the sky lies on it.
    col=mix(col,sky,smoothstep(.70,.74,own.y+fray*.1)*.22);
  }else if(p==27||p==12&&kesGlow>0.){
    col=mix(col*1.18,paint*vec3(1.30,1.02,.62)*1.25,kesGlow*max(kesLamp.w,.12));
  }else if(p==17){
    col=mix(col,vec3(1.30,.30,.08),max(kesLamp.w,.25));
  }else if(p==16){
    col=mix(col,paint*vec3(1.25,.95,.80),smoothstep(.62,.80,edge)*lit*.5);
  }
  return mix(col,inkInk,line*.86);
}
`;
const TRIM = /* glsl */ `
{
  int part=int(vPart+.5);part-=(part/32)*32;
  kesPart=part;
  vec3 a=abs(vFace),c=diffuseColor.rgb;
  inkOwn=a.y>max(a.x,a.z)?vOwn.xz:a.x>a.z?vOwn.zy:vOwn.xy;
  if(part==12){
    vec4 t=vArt.x>1.5?texture2D(kesArt,vec2(vArt.x-2.,fract(vArt.y))):texture2D(coachArt,vArt);
    if(vArt.x>1.5&&t.a<.5)discard;
    c=t.rgb;kesGlow=vArt.y>1.5?1.:0.;
  }else if(part==27){
    // Sky above, earth below, and a small bird that never moves.
    if(dot(vArt,vArt)>1.)discard;
    float s=sin(kesLevel.x),k=cos(kesLevel.x);
    vec2 v=vec2(vArt.x*k-vArt.y*s,vArt.x*s+vArt.y*k);v.y-=kesLevel.y;
    c=mix(vec3(.30,.10,.045),vec3(.085,.34,.40),smoothstep(-.012,.012,v.y));
    c=mix(c,vec3(.90,.78,.52),max(kesBand(v.y,-.022,.022),(kesBand(abs(v.y),.27,.30)*step(abs(v.x),.22)+kesBand(abs(v.y),.54,.57)*step(abs(v.x),.34))));
    float bird=max(kesBand(abs(vArt.x),.20,.58)*kesBand(vArt.y,-.035,.035),1.-smoothstep(.055,.075,length(vArt)));
    bird=max(bird,kesBand(vArt.y+.5*(.24-abs(vArt.x)),-.03,.035)*step(abs(vArt.x),.24));
    c=mix(c,vec3(.95,.26,.05),bird);
    c=mix(c,inkInk,smoothstep(.90,.94,length(vArt)));
    kesGlow=1.;
  }else if(part==15)c=driverTop*c;
  else if(part==16)c=driverSkin*c;
  else if(part==18){
    float g=texture2D(inkNoise,vec2(vOwn.x*1.1,vOwn.z*.12+floor(vOwn.x*6.67)*.37)).a;
    c=mix(c,c*vec3(.50,.40,.36),kesBand(fract(g*6.),.0,.34)*.7);
  }else if(part==26||part==9){
    c*=1.-.16*step(.5,fract((inkOwn.x+inkOwn.y)*30.))*(1.-smoothstep(.2,.5,fwidth(inkOwn.x*30.)));
  }
  diffuseColor.rgb=c;
  bool shown=part==12||part==27;
  inkBase=shown?vec3(.35):c;
  inkLine=shown?1.:2.;
  inkPen=shown||part==6||part==31||part==20?0.:part==16||part==19?.3:.7;
  inkOpen=kesOpen(vBody);
  // The corners below the seats fill with ink.
  inkOcc=.6*(1.-smoothstep(1.05,1.62,vBody.y))*step(-2.2,vBody.z)*step(abs(vBody.x),1.3);
}
`;

const still = () => ({ kesMove: { value: Array.from({ length: TURNS }, () => new T.Vector3()) }, kesFlight: { value: new T.Vector4() }, kesLamp: { value: new T.Vector4() } });
export type KestrelMotion = ReturnType<typeof still>;

/** `body` and `glass` are the outside, `cockpit` is the inside, `rotor` the blades. */
function draw(kind: "body" | "glass" | "cockpit" | "rotor", motion: KestrelMotion, more: Record<string, { value: unknown }> = {}) {
  const inside = kind === "cockpit", glass = kind === "glass";
  const m = new T.MeshLambertMaterial(glass ? { transparent: true, depthWrite: false, side: T.DoubleSide } : { vertexColors: true, side: T.DoubleSide });
  inked(m, { moves: true, own: true, line: 2 });
  m.defines = { ...m.defines, BEND_RIGID: "", INK_SHINE: "", ...(glass ? { KES_GLASS: "" } : {}), ...(inside ? { KES_INSIDE: "" } : {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, motion, more, { coachArt: { value: coachSheet() }, kesArt: { value: kestrelSheet() }, driverTop: cabin.driverTop, driverSkin: cabin.driverSkin });
    const v = "varying vec4 hub_;\n";
    shader.vertexShader = VERTEX + v + shader.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  vec3 way=vec3(0.);
  if(hub.w>.5){way=kesWay();objectNormal=kesTurn(objectNormal,way);}
  vFace=objectNormal;vOwn=position;vPart=part;vRim=rim*${RIM};vArt=uv;hub_=hub;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
  if(hub.w>.5)transformed=hub.xyz+kesTurn(transformed-hub.xyz,way);${kind === "rotor" ? `
  // At rest the blades hang. As they gather speed they lift.
  {float r=max(length(position.xz)-1.,0.)/6.2;transformed.y+=.42*r*r*kesFlight.x;}` : ""}
  vBody=transformed;`)
      // What belongs to the eye is never bent with the city.
      .replace("#include <project_vertex>", `#include <project_vertex>
  ${inside ? "" : "if(kesFlight.w>.5)"}{mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;}`);
    if (inside) shader.vertexShader = shader.vertexShader.replace("#include <shadowmap_vertex>", `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  {
    // Ask for shadow above the rotor: houses and hills darken the cockpit, the machine itself does not.
    vec4 seat_=modelMatrix*vec4(transformed,1.);
    seat_.xyz+=inkToSunV*min(14.,(4.8-transformed.y)/max(inkToSunV.y,.2));
    vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*seat_;
  }
#endif`).replace("void main() {", "uniform vec3 inkToSunV;\nvoid main() {");
    if (inside) Object.assign(shader.uniforms, { inkToSunV: inkUniforms.inkToSun });
    let dress = inside ? TRIM : PAINTWORK;
    if (kind === "rotor") dress = dress.replace("if(kesFlight.w>.5)discard;", "").replace("if(part<=2||part==12||part==21){", "if(false){");
    shader.fragmentShader = v + shader.fragmentShader
      .replace("void main() {", PARS + (inside ? INSIDE : OUTSIDE) + "void main() {")
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + dress);
    if (glass) shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a=kesSee;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "kestrel-3-" + kind;
  return m;
}

/** One helicopter seen from outside. */
export function kestrelSkin() {
  const motion = still(), body = draw("body", motion), glass = draw("glass", motion), tail = arcs(4, 1.18);
  return { motion, body, glass, tail, hide: (on: boolean) => { motion.kesFlight.value.w = on ? 1 : 0; }, dispose: () => { body.dispose(); glass.dispose(); tail.dispose(); } };
}
export type KestrelSkin = ReturnType<typeof kestrelSkin>;
export { bodyShadow };

export function rotorSkin() {
  const motion = still(), blades = draw("rotor", motion), sweep = arcs(9, 7.3), cast = arcs(9, 7.3, true, sweep.uniforms);
  return { motion, blades, sweep, cast, sit: (on: boolean) => { motion.kesFlight.value.w = on ? 1 : 0; sweep.uniforms.inside!.value = on ? 1 : 0; }, dispose: () => { blades.dispose(); sweep.dispose(); cast.dispose(); } };
}
export type RotorSkin = ReturnType<typeof rotorSkin>;

/** The one cockpit there is. */
export const cockpit = { ...still(), kesSun: { value: new T.Vector3(0, 1, 0) }, kesLevel: { value: new T.Vector2() } };
let trim: T.MeshLambertMaterial | null = null;
export const cockpitMaterial = () => (trim ??= draw("cockpit", cockpit, { kesSun: cockpit.kesSun, kesLevel: cockpit.kesLevel }));

/**
 * A rotor at speed, the way a comic draws one: a few arcs of dry ink, heavy at the front
 * and thin behind, and the colours of the painted tips as broken rings at the rim.
 */
function arcs(rows: number, reach: number, shadow = false, share?: Record<string, T.IUniform>) {
  return new T.ShaderMaterial({
    side: T.DoubleSide, transparent: !shadow, depthWrite: shadow, blending: T.NoBlending,
    uniforms: share ?? { ...inkUniforms, bendState, rows: { value: rows }, reach: { value: reach }, spin: { value: 0 }, inside: { value: 0 } },
    vertexShader: BEND_GLSL + /* glsl */ `
varying vec2 at;varying vec3 inkSite;uniform float inside;${shadow ? "varying vec2 deep;" : ""}
void main(){
  at=position.xy;
  vec4 p=modelMatrix*vec4(position,1.);inkSite=p.xyz;
  if(inside<.5||${shadow ? "true" : "false"})p.xyz=bendBody(p.xyz,modelMatrix[3].xyz,normalize(modelMatrix[1].xz+vec2(0.,1e-5)));
  gl_Position=projectionMatrix*viewMatrix*p;${shadow ? "deep=gl_Position.zw;" : ""}
}`,
    fragmentShader: (shadow ? "#include <packing>\nvarying vec2 deep;\n" : "") + INK_PARS + /* glsl */ `
varying vec2 at;
uniform float rows,reach,spin,inside;
float chance(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){
  if(spin<.05)discard;
  float r=length(at)/reach,a=atan(at.y,at.x)*.159155+.5,big=step(6.,rows),thin=fwidth(r)*rows;
  if(r>1.||r<.10)discard;
  float y=r*rows,row=floor(y),h=chance(row+3.),e=chance(row+17.),tip=step(rows-1.,row);
  // Two or three strokes in a ring, none at all in some.
  float n=tip>.5?3.:2.+step(.55,h),s=fract(a*n+h*7.),run=(tip>.5?.74:.20+.42*e)*smoothstep(.25,.95,spin);
  if(tip<.5&&chance(row+41.)<mix(.30,.46,inside)*big)discard;
  float back=1.-s/run;               // 1 where the stroke begins, 0 where it thins out
  if(back<0.)discard;
  float dry=texture2D(inkNoise,vec2(a*2.1+row*.37,r*rows*.93)).a,body=smoothstep(0.,.05,1.-back)*(.25+.75*back);
  float wide=(tip>.5?.30:.16+.13*h)*body*mix(1.,.72,inside)-(dry-.42)*.30*(1.15-back);
  float off=abs(fract(y)-.5+(tip>.5?.0:(h-.5)*.5));
  // Seen from the edge a stroke gets thinner than a pixel. Keep it whole there, or it breaks into dashes.
  if(off>max(wide,thin*.75))discard;
  if(dry<(.40+.16*(1.-back))*(1.-smoothstep(.12,.5,thin)))discard;
${shadow ? "  gl_FragColor=packDepthToRGBA(.5*deep.x/deep.y+.5);" : /* glsl */ `
  vec3 col=inkInk*1.05+inkShade*.04;
  if(tip>.5&&big>.5){
    // Mustard, crimson and cream, from the very tip inwards.
    float k=fract(y);vec3 hue=k>.62?vec3(.78,.36,.035):k>.36?vec3(.45,.035,.025):vec3(.82,.70,.47);
    col=hue*mix(inkShade*.8+.05,inkSun*.95,.75);
  }else if(tip>.5)col=vec3(.82,.70,.47)*mix(inkShade*.8+.05,inkSun*.95,.75);
  gl_FragColor=vec4(col,inkMark(col,0.,0.));`}
}`,
  });
}

/** Rain on the bubble. Drops run down while you hover and stream back over the roof when you fly. */
export const wet = { rain: { value: 0 }, clock: { value: 0 }, flow: { value: 0 }, dim: { value: 0 } };
let pane: T.ShaderMaterial | null = null;
export const wetMaterial = () => (pane ??= new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: wet,
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: /* glsl */ `
varying vec2 v;uniform float rain,clock,flow,dim;
float chance(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void main(){
  if(rain<.02)discard;
  float mark=0.,ink=0.;
  for(int i=0;i<2;i++){
    float k=float(i),cell=mix(.115,.055,k);
    vec2 q=v/cell;q.x+=k*3.7;float col=floor(q.x);
    // Speed is added up over time, so drops never jump when the pace changes.
    q.y-=(1.-k)*flow/cell*(.4+chance(vec2(col,k)));
    vec2 c=vec2(col,mod(floor(q.y),211.));
    float id=chance(c+k*17.),life=fract(clock*(.10+.16*id)+id*9.);
    if(id>rain*.44)continue;
    vec2 at=fract(q)-.5-.5*(vec2(chance(c+3.),chance(c+9.))-.5);
    float size=(.07+.13*fract(id*57.))*smoothstep(0.,.08,life);
    at.y*=k<.5?.60:.9;if(at.y>0.)at.x*=1.+at.y*1.6;
    float d=length(at),w=fwidth(d)*.8;
    ink=max(ink,1.-smoothstep(size-w,size+w,d));
    mark=max(mark,(1.-smoothstep(size*.72-w,size*.72+w,length(at+vec2(.02,-.03))))*.85);
  }
  if(ink<.02)discard;
  gl_FragColor=vec4(mix(vec3(.02,.03,.06),mix(vec3(.70,.80,.88),vec3(.34,.46,.62),dim),mark),ink*mix(.58,.46,mark));
}`,
}));

/** What the rotor does to the ground: a few curled strokes of dust, or rings running out over water. */
export function washMaterial() {
  return new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.NoBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { ...inkUniforms, bendState, power: { value: 0 }, water: { value: 0 } },
    vertexShader: BEND_GLSL + "varying vec2 at;varying vec3 inkSite;void main(){at=position.xy;vec4 p=modelMatrix*vec4(position,1.);inkSite=p.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(bendWorld(p.xyz),1.);}",
    fragmentShader: INK_PARS + /* glsl */ `
varying vec2 at;uniform float power,water;
void main(){
  if(power<.03)discard;
  float r=length(at),a=atan(at.y,at.x)*.159155+.5;bool on=false;vec3 col=vec3(0.);
  // Drawn eight times a second, like the puffs.
  float t=floor(inkAir.z*8.)/8.;
  for(int i=0;i<4;i++){
    float k=float(i),life=fract(t*mix(.42,.30,water)+k*.25),turn=floor(t*mix(.42,.30,water)+k*.25)*.37+k*.29;
    float R=mix(3.6,mix(10.,13.5,water),life),swirl=(1.-water)*(r-R)*.055;
    float press=texture2D(inkNoise,vec2((a+swirl+turn)*mix(1.6,.9,water),k*.21+turn)).a,ends=mix(.60,.47,water)+.10*life;
    float wide=mix(.13,.10,water)*(1.-life*.75)*smoothstep(ends,ends+.10,press)*power;
    float d=abs(r-R-mix(.55,.16,water)*sin((a+turn)*mix(37.7,75.4,water))*(.4+life));
    if(wide>.01&&d<wide)on=true;
  }
  if(!on)discard;
  col=mix(vec3(.80,.62,.44),vec3(.88,.92,.90),water)*mix(inkShade,inkSun,.72);
  gl_FragColor=vec4(col,inkMark(col,0.,0.));
}`,
  });
}
