import * as T from "three";
import { inked } from "@/ink/language";
import { CREASE, RIM } from "@/ink/build/creases";
import { coachSheet } from "./livery";

/**
 * Cars drawn the way a motoring illustrator inks them. One material draws every
 * part of a car in a single call. Paint shows a hard-edged picture of the street:
 * pale sky, a dark row of roofs, the road below. The roofs belong to the town, so
 * they slide over the bonnet as you drive. Creases get a pen line of a true width.
 */

/** 1 between tall buildings, 0 in open country. Set once a frame. */
export const coachTown = { value: new T.Vector2(1, 0) };
export type WheelMotion = { value: T.Vector2 };
/** x engine running, y braking, z scars from 0 to 1, w how fast the wheels blur. */
export type CoachState = { value: T.Vector4 };

const VERTEX = /* glsl */ `
attribute float part;
attribute vec3 rim;
varying vec3 vBody,vFace,vRim;
varying vec4 vSpoke;
varying float vPart;
varying vec2 vArt;
#ifdef COACH_CUT
uniform float coachCut;
#endif
#ifndef COACH_GLASS
attribute vec4 hub;
uniform vec2 wheel;
vec3 turnWheel(vec3 p){
  if(hub.w<2.5){float a=-wheel.x,c=cos(a),s=sin(a);p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c);}
  if(hub.w<1.5||hub.w>2.5){float a=wheel.y,c=cos(a),s=sin(a);p.xz=vec2(p.x*c+p.z*s,p.z*c-p.x*s);}
  return p;
}
#endif
`;
const FRAGMENT = /* glsl */ `
varying vec3 vBody,vFace,vRim;
varying vec4 vSpoke;
varying float vPart;
varying vec2 vArt;
uniform sampler2D coachArt;
uniform vec4 coach;
uniform vec2 coachTown;
#ifdef COACH_CUT
uniform float coachCut;
#endif
int coachPart=0;
float coachSee=1.;
float coachHash(float n){return fract(sin(n*127.1)*43758.5453);}
float coachBand(float x,float a,float b){float w=fwidth(x)*.75+1e-4;return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
// The row of roofs round the car, one block at a time.
float coachRoof(vec3 R,vec3 P){
  float a=atan(R.x,R.z)*3.1+(P.x+P.z)*.019,h=coachHash(mod(floor(a),61.)),tip=abs(fract(a)-.5);
  return mix(.03+.05*tip,.14+.80*h*h+step(.72,h)*.16*step(tip,.16),coachTown.x);
}
${CREASE}
vec3 inkShine(vec3 col,vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float lit,float open,float fray,float black){
  vec3 R=reflect(-V,N);
  float edge=1.-clamp(dot(N,V),0.,1.),steep=edge*edge*edge,night=inkAir.x;
  float up=R.y/max(length(R.xz),.05),roof=coachRoof(R,P);
  float sky=smoothstep(roof-.02,roof+.02,up+fray*.03),ground=1.-smoothstep(-.03,.0,up),town=(1.-sky)*(1.-ground);
#ifdef INK_INDOORS
  float hall=inkRoomAt(P);
  if(hall>-.5){
    // Under a roof the paint mirrors dark rafters and long panes of light between them.
    float far=(8.6-P.y)/max(R.y,.02);vec2 c=P.xz+R.xz*far;
    float pane=coachBand(fract(c.x*.155+.13),.16,.60)*coachBand(c.y,-9.,16.)*(1.-coachBand(fract(c.y*.21),.0,.055));
    // One bright line where the open front of the hall meets the floor.
    sky=max(pane*smoothstep(.10,.16,up),coachBand(up+fray*.02,.06,.12)*.6);town=(1.-sky)*(1.-ground)*.55;
  }
#endif
  // From a hand's breadth away the roofs in the paint would be great blocks. Close by they fade.
  town*=mix(.30,1.,smoothstep(3.,5.,length(vViewPosition)));
  vec3 skyTone=mix(inkLow,inkTop,smoothstep(.2,1.8,up)),dark=inkInk*1.15+inkShade*.05,road=inkInk*.9+inkBounce*.26;
#ifdef INK_INDOORS
  if(hall>-.5){vec3 hue=inkRoom(hall,1).rgb;skyTone=hue/max(max(hue.r,max(hue.g,hue.b)),.01)*.95+.06;road=inkInk*.8+inkRoom(hall,2).rgb*.45;night=0.;}
#endif
  // After dark the windows along the street leave amber marks on anything polished.
  float row=atan(R.x,R.z)*9.3+(P.x+P.z)*.057,win=step(.70,coachHash(mod(floor(row),97.)))*step(.2,fract(row))*town*coachBand(up,.10,.10+.34*coachHash(floor(row)+5.));
  vec3 amber=vec3(1.05,.62,.20)*night*coachTown.x;
  int p=coachPart;
  float glint=smoothstep(.988,.992,dot(R,L)+fray*.006)*open*(1.-night*.75),shade=dot(paint,vec3(.35,.5,.15));
  float line=inkCrease(vRim,.0125+.010*fray)*(1.-step(.5,coach.w)*step(.5,vSpoke.z));
  if(p<=2){
    float g=p==0?1.:p==1?.66:.18;
    vec3 pale=mix(skyTone,paint*1.2,.30);
    // Black paint keeps its black: it is a colour here, not a mirror.
    col=mix(col,pale,sky*g*(.13+.62*steep)*(.40+.60*open)*mix(.34,1.,smoothstep(.02,.16,shade)));
    col=mix(col,col*.56+dark*.18,town*g*(.42+.34*edge));
    col=mix(col,col*.66+road*.22,ground*g*(.34+.34*edge));
    col+=amber*win*g*.55;
    col=mix(col,mix(paint*1.7+.16,vec3(1.,.97,.90),.62),glint*g*g*.86);
    col=mix(col,inkInk,line*.88);
  }else if(p==5||p==6){
    // Bright metal is almost all reflection: white sky, black town, a warm road.
    vec3 metal=sky*mix(skyTone*1.08,vec3(1.,.97,.92)*dot(skyTone,vec3(.35,.5,.15))*1.3,.45)+town*dark*1.3+ground*(road*1.5+paint*.10);
    metal=mix(metal,vec3(1.,.96,.88)*(1.-night*.6),coachBand(up,-.045,.0)*.8);
    col=mix(col,metal*mix(vec3(1.),paint*1.25+.1,p==5?.7:.25),p==5?.46:.80);
    col+=amber*win*.7;
    col=mix(col,vec3(1.),glint*.95);
    col=mix(col,inkInk,line*.8);
  }else if(p==7){
    // Glass: deep teal ink, the sky laid over it, and two slanted slashes of light.
    vec3 deep=vec3(.024,.052,.066)+skyTone*.035,cool=skyTone*mix(vec3(.50,.78,.86),vec3(1.),.35);
    float along=dot(inkOwn,vec2(.80,.60))+(R.x-R.z)*1.1,slash=max(coachBand(fract(along*.46),.20,.27),coachBand(fract(along*.46),.32,.52));
    col=mix(deep,cool,sky*(.05+.50*steep));
    col=mix(col,skyTone,slash*sky*.30*(1.-night*.6));
    col=mix(col,road*.55,ground*.22);
    col+=amber*win*.9;
    col=mix(col,vec3(1.),glint*.8);
    coachSee=clamp(.64+sky*(.05+.5*steep)+slash*sky*.10+glint+win*night*.3,0.,.97);
    col=mix(col,inkInk,line*.9);
    coachSee=max(coachSee,line*.9);
  }else if(p==11){
    // Lamps. Red ones brake, pale and amber ones light the road after dark.
    float red=step(paint.g*2.2,paint.r),on=coach.x*clamp(night*1.6+inkAir.y*.9,0.,1.);
    vec3 cold=mix(paint*(.62+.38*lit),skyTone,sky*(.16+.5*steep));
#ifdef INK_INDOORS
    if(hall>-.5)on=coach.x;
#endif
    // Ribs moulded into the lens.
    cold*=1.-.30*coachBand(fract(inkOwn.x*7.),.0,.16);
    vec3 hot=mix(vec3(1.35,1.12,.72),vec3(1.10,.16,.08),red);
    col=mix(cold,hot,max(on*mix(1.,.62,red),coach.x*coach.y*red));
    col=mix(col,vec3(1.),glint*.7);
    col=mix(col,inkInk,line*.8);
  }else if(p==12){
    col=mix(col,skyTone,sky*(.05+.4*steep));
    col=mix(col,inkInk,line*.85);
  }else if(p==3){
    // Rubber: black with one soft light along the shoulder.
    col=mix(inkInk*.75+paint*.35,skyTone*.55,sky*(.05+.35*steep));
  }else{
    col=mix(col,col*.7,town*.3);
    col=mix(col,inkInk,line*.7);
  }
  return col;
}
`;
const DRESS = /* glsl */ `
#ifdef COACH_CUT
if(vBody.z>coachCut)discard;
#endif
{
#ifdef COACH_GLASS
  int part=7,livery=0;
#else
  int part=int(vPart+.5),livery=part/32;part-=livery*32;
#endif
  coachPart=part;
  vec3 a=abs(vFace),c=diffuseColor.rgb;
  inkOwn=a.y>max(a.x,a.z)?vBody.xz:a.x>a.z?vBody.zy:vBody.xy;
  if(part==12)c=texture2D(coachArt,vArt).rgb;
  if(part<=2){
    float side=abs(vBody.x);
    if(livery==1&&vFace.y>.30){
      // Two broad stripes and a pinstripe over bonnet, roof and boot.
      c=mix(c,vec3(.012,.012,.017),max(coachBand(side,.13,.62),coachBand(side,.70,.745)));
    }else if(livery==1&&vFace.z>.6){
      // The tail is one black panel with the lamps set in it.
      c=mix(c,vec3(.012,.012,.017),coachBand(vBody.y,1.12,1.53)*step(side,1.74));
    }else if(livery==2){
      // Cab: yellow above the waist, black below, a chequer between.
      float belt=vBody.y;vec2 k=floor(vec2(vBody.z*5.2,belt*7.));
      vec3 roof=c,sill=vec3(.018,.019,.024);
      c=mix(sill,roof,smoothstep(1.40,1.41,belt));
      if(a.x>.5&&belt>1.18&&belt<1.44)c=mod(k.x+k.y,2.)>.5?roof:sill;
    }else if(livery==3){
      // Rally blocks that rake back from the front wheel.
      float r=vBody.z-vBody.y*.62;
      if(a.x>.45||vFace.y>.5)c=mix(c,vec3(.83,.72,.52),coachBand(r,-1.15,-.55));
      if(a.x>.45||vFace.y>.5)c=mix(c,vec3(.60,.075,.045),coachBand(r,-.55,.30));
    }else if(livery==5){
      c=mix(vec3(.016,.017,.022),c,smoothstep(.66,.67,vBody.y));
    }else if(livery==4&&a.x>.5){
      c=mix(c,vec3(.82,.71,.50),coachBand(vBody.y,1.30,1.36));
    }
    // Scars: bare primer with a torn, inked edge.
    if(coach.z>.02){
      float scar=texture2D(inkNoise,inkOwn*.137+.31).a*.62+texture2D(inkNoise,inkOwn*.53).a*.38,t=1.-coach.z*.42;
      c=mix(c,vec3(.17,.135,.12),smoothstep(t,t+.008,scar)*.85);
      c=mix(c,inkInk,coachBand(scar,t-.010,t+.006)*.8);
    }
  }
#ifndef COACH_GLASS
  // A turning wheel is drawn as arcs, never as spokes that jump.
  if(coach.w>.01&&vSpoke.z>.5&&vSpoke.z<2.5&&part!=3){
    float r=length(vSpoke.xy),row=floor(r*24.),run=fract(atan(vSpoke.y,vSpoke.x)*.159155+coachHash(row)+inkAir.z*(.23+.4*coachHash(row+9.)));
    vec3 smear=mix(c*.45,vec3(.055,.06,.075),step(run,.34+.3*coachHash(row+3.)));
    c=mix(c,smear,coach.w*.9);
    if(coach.w>.5){coachPart=4;inkLine=0.;}
  }
#endif
  diffuseColor.rgb=c;
  inkBase=part==7?vec3(.02):c;
  inkLine=min(inkLine,coachPart==3||part==10?1.:part==8||part==9?1.:2.);
  inkPen=part<=2?.75:part==8||part==9||part==12?.5:0.;
}
`;

/** Bodies are moved and turned by the bent city, never stretched (see bend.ts). */
export function keepShape<M extends T.Material>(m: M): M {
  m.defines = { ...m.defines, BEND_RIGID: "" };
  return m;
}
/** Everything behind this z is left out when you sit in the car yourself. */
export type CoachCut = { value: number };
export const WHOLE = 99;
function draw(glass: boolean, wheel: WheelMotion, state: CoachState, indoors = false, cut?: CoachCut) {
  const m = new T.MeshLambertMaterial(glass ? { color: "#1b2833", transparent: true, depthWrite: false } : { vertexColors: true });
  inked(m, { moves: true, own: true, line: 2, indoors });
  m.defines = { ...m.defines, BEND_RIGID: "", INK_SHINE: "", ...(glass ? { COACH_GLASS: "" } : {}), ...(cut ? { COACH_CUT: "" } : {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { wheel, coach: state, coachTown, coachArt: { value: coachSheet() }, ...(cut ? { coachCut: cut } : {}) });
    shader.vertexShader = VERTEX + shader.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
  vFace=objectNormal;vBody=position;vPart=part;vRim=rim*${RIM};vArt=uv;vSpoke=vec4(0.);
#ifndef COACH_GLASS
  if(hub.w>.5)objectNormal=turnWheel(objectNormal);
#endif`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
#ifndef COACH_GLASS
  if(hub.w>.5){vec3 q=turnWheel(transformed-hub.xyz);transformed=hub.xyz+q;vSpoke=vec4(q.yz,hub.w,0.);}
#endif`);
    // From the driver's seat the bonnet belongs to the eye, so it does not bend with the city.
    if (cut) shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  if(coachCut<${WHOLE - 1}.){mvPosition=modelViewMatrix*vec4(transformed,1.);gl_Position=projectionMatrix*mvPosition;}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", FRAGMENT + "void main() {")
      .replace("#include <color_fragment>", "#include <color_fragment>\n" + DRESS);
    if (glass) shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a=coachSee;\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => (glass ? "coach-glass-2" : "coach-2") + (indoors ? "-in" : "") + (cut ? "-cut" : "");
  return m;
}

const still = { value: new T.Vector2() }, off = { value: new T.Vector4(0, 0, 0, 0) };
let parked: T.MeshLambertMaterial | null = null, panes: T.MeshLambertMaterial | null = null, hallPanes: T.MeshLambertMaterial | null = null;
/** For cars that stand still with the engine off. Shared by all of them. */
export const coachMaterial = () => (parked ??= draw(false, still, off));
/** See-through glass for the cars you can look into. */
export const glassMaterial = (indoors = false) => (indoors ? (hallPanes ??= draw(true, still, off, true)) : (panes ??= draw(true, still, off)));
/** For one moving car: its own wheels, lamps and scars. */
export function movingCoach(indoors = false, cut?: CoachCut) {
  const wheel: WheelMotion = { value: new T.Vector2() }, state: CoachState = { value: new T.Vector4(1, 0, 0, 0) }, material = draw(false, wheel, state, indoors, cut);
  return { material, wheel, state, show: (z: number) => { if (cut) cut.value = z; }, dispose: () => material.dispose() };
}
/** Shadow material for the same bodies. */
export const bodyShadow = keepShape(new T.MeshDepthMaterial());
