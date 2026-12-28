"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { figure, LOOKS, type Look, type Player } from "@/ink/build/figures";
import { inked } from "@/ink/language";
import { seen } from "@/ink/palette";
import { stroller } from "@/game/world/plough";
import { Parcel } from "./parcel";
import { inView, look, view } from "./view";

/**
 * Everyone on foot. The figures are cut in `ink/build/figures.ts`; here they are
 * dressed, drawn and moved. One shared company holds every person in the world,
 * so a whole bazaar costs a handful of draws. The vertex shader bends hips,
 * knees, ankles, shoulders and elbows. The feet carry the body: whichever foot is
 * lower stands on the ground, so nobody glides.
 */

/** Cars and doors are drawn at about twice life size. People match them. */
export const PERSON_SCALE = 1.32;
export { LOOKS, type Look };

export type Outfit = {
  look: Look | Player; top: string; bottom: string; skin: string; hair: string; accent: string;
  trim?: string;
  /** Which drawn face, 0 to 7. */
  face?: number;
  /** Cloth pattern: under 4 plain, 4 stripes, 5 small motifs, 6 check, 7 flowers. */
  print?: number;
  /** Slight or heavy: 0.88 to 1.16. */
  build?: number;
  /** 0 to 1. Settles which leg they stand on and how they glance about. */
  seed?: number;
};
/** 0 stand or walk, 1 sit, 2 talk, 3 on the phone, 4 arms folded, 5 hands behind the back, 6 basket on the head, 7 busy hands, 8 wave, 9 ride a motorbike, 10 sit and steer.
 * The cricket match: 11 bat, 12 bowl, 13 crouch ready, 14 clap, 15 sit and clap, 16 throw, 17 pick up, 18 catch, 19 both arms up, 20 one finger up, 21 signal a four, 22 carry the bat. */
export type Pose = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22;
export type Act = { phase: number; stride: number; pose?: Pose; umbrella?: boolean; /** Poses from 11 on: how far through the movement, 0 to 1. A bat adds its shot: 0 drive, 1 across the line, 2 over the top, 3 block. */ part?: number };

/** How far the legs swing and how fast they turn over, so a foot on the ground stays put. */
export function gait(speed: number, size = 1) {
  const stride = Math.min(1.35, 0.3 + speed * 0.21) * Math.min(1, speed / 0.35);
  const reach = 2 * 0.93 * PERSON_SCALE * size * Math.sin(0.47 * Math.max(0.12, stride));
  return { stride, turn: (Math.PI * speed) / reach };
}

const MOVE = /* glsl */ `
attribute vec4 tag;                 // bone, dye, side, kind
#ifdef USE_INSTANCING
attribute vec4 dyeA,dyeB,act;       // four paints; two paints, face, pattern and seed; phase, stride, pose, umbrella
#endif
flat varying vec3 dress,dressTrim;
flat varying vec4 dressIs;          // kind, seed, pattern, face
varying vec2 dressAt;
varying vec3 dressRun;
#ifdef USE_INSTANCING
vec3 dyed(float v){return pow(vec3(floor(v/65536.),mod(floor(v/256.),256.),mod(v,256.))/255.,vec3(2.2));}
vec3 pX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c+p.z*s,p.z*c-p.y*s);}
vec3 pY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
vec3 pZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
#define TURN(J,R,A) {float a_=A;p=(J)+R(p-(J),a_);n=R(n,a_);}
// Swing of the hip, bend of the knee, tilt of the foot.
vec3 legs(float side,float phase,float g,float sit,float still,float seed){
  float f=phase+(side<0.?3.14159:0.),s=sin(f),c=cos(f),run=smoothstep(.95,1.3,g);
  float hip=g*(.47*s+.05+.12*run),knee=g*(.10+(.90+.5*run)*pow(max(0.,c),1.4)+.14*max(0.,s)*step(c,0.)),foot=g*(.26*smoothstep(.5,1.,s)-.75*smoothstep(.35,1.,-s));
  float ease=still*step(0.,side*(seed-.5));
  return mix(vec3(hip+ease*.15,knee+ease*.30,foot),act.z>8.5&&act.z<9.5?vec3(1.22,1.62,-.1):vec3(1.48,1.47,0.),sit);
}
float stand(vec3 l){return .935-.465*cos(l.x)-.47*cos(l.x-l.y)+min(0.,.15*sin(l.z));}
// How far cloth hanging at depth d is carried forward and lifted by a leg.
vec2 fall(vec3 l,float d){float a=min(d,.465),b=max(0.,d-.465);return vec2(sin(l.x)*a+sin(l.x-l.y)*b,d-cos(l.x)*a-cos(l.x-l.y)*b);}
// Shoulder swing and spread, forearm turn, elbow.
vec4 arms(float side,float g,float z,float seed,float umbrella){
  float s=sin(act.x+(side<0.?3.14159:0.)),run=smoothstep(.95,1.3,g),t=act.x;
  vec4 a=vec4(-.42*g*s+.03,.06,.40+.4*run,.24+.10*step(.5,fract(seed*7.+side*.25))+g*(.06+.24*max(0.,-s))+run*1.0);
  if(z<.5){}
  else if(z<1.5)a=vec4(.44,.10,.42,.74+.05*sin(t));
  else if(z<2.5){float live=side*(seed-.5)<0.?1.:.3;a=vec4(.20+.22*live+.16*live*sin(t*.9),.09+.13*live*sin(t*.63),.35-.35*live*sin(t*.47),.45+live*(1.05+.35*sin(t*1.1)));}
  else if(z<3.5){if(side<0.)a=vec4(.60,.10,.55,2.02);}
  else if(z<4.5)a=vec4(.36,.02,1.30,1.58);
  else if(z<5.5)a=vec4(-.30,.08,2.35,.80);
  else if(z<6.5){if(side<0.)a=vec4(2.62,.26,.9,.72);}
  else if(z<7.5)a=vec4(.42+.10*sin(t*1.9+side),.10,.30,1.25+.22*sin(t*1.9+side*1.3));
  else if(z<8.03){if(side<0.)a=vec4(2.55,.30+.28*sin(t*3.),0.,.45);}
  else if(z<8.5){if(side<0.)a=mix(a,vec4(2.08,.24,.05,.12),clamp((z-8.05)*2.5,0.,1.));}
  else a=z<9.5?vec4(.98,.16,.12,.34):vec4(.78,.08,.20,.72);
  return side>0.?mix(a,vec4(.36,.06,.42,1.95),umbrella):a;
}
// ---- cricket. Hands are led to a point, and the arm follows them.
#define SWAY(J,R,A) {float a_=A;p=(J)+R(p-(J),a_);n=R(n,a_);}
vec3 aim(vec3 v,vec3 u){vec3 c=vec3(-u.z,0.,u.x);float k=-u.y;return v*k+cross(c,v)+c*dot(c,v)/max(1.+k,.06);}
// The swing of the bat, and of the hands that hold it.
void stroke(inout vec3 p,inout vec3 n,float w){
  float shot=floor(w),q=fract(w),up=smoothstep(.02,.34,q),hit=smoothstep(.38,.62,q),rest=smoothstep(.80,1.,q);
  vec3 C=vec3(0.,1.52,.08);
  if(shot>.5&&shot<1.5){
    float on=up*(1.-rest);
    SWAY(C,pZ,-.3*(1.-on))
    SWAY(C,pX,1.02*on)
    SWAY(C,pY,mix(-1.25*up,1.75,hit)*(1.-rest))
  }else{
    float back=shot>2.5?-.95:shot>1.5?-2.05:-1.8,through=shot>2.5?.08:shot>1.5?2.75:2.05;
    SWAY(C,pZ,mix(mix(mix(-.3,back,up),through,hit),-.3,rest))
  }
}
// How far the knees bend, how wide the feet stand, how far the front foot goes, how far the body leans.
vec4 stoop(float z,float w){
  float q=fract(w);
  if(z<11.5){float shot=floor(w),k=shot>.5&&shot<1.5?0.:smoothstep(.2,.46,q)*(1.-smoothstep(.8,1.,q));return vec4(.40+.12*k,.15,.30*k,-.26-.10*k);}
  if(z<12.5)return vec4(0.,0.,0.,w<.02?0.:mix(.16*smoothstep(.02,.3,w),-.78,smoothstep(.36,.72,w))*(1.-smoothstep(.8,1.,w)));
  if(z<13.5)return vec4(.56*w,.05+.13*w,0.,-.60*w);
  if(z>15.5&&z<16.5)return vec4(.12,.10,.12*w,mix(.16*smoothstep(0.,.4,w),-.42,smoothstep(.42,.75,w))*(1.-smoothstep(.8,1.,w)));
  if(z>16.5&&z<17.5){float s=smoothstep(0.,.42,w)*(1.-smoothstep(.6,1.,w));return vec4(1.02*s,.12*s,0.,-.95*s);}
  if(z>17.5&&z<18.5)return vec4(.22,.10,0.,mix(-.18,.08,w));
  return vec4(0.);
}
// Where a hand is, in the frame of the chest.
vec3 hand(float side,float z,float w,float t,float lean){
  vec3 H=vec3(side*.25,.95,.05),J=vec3(0.,1.02,0.);
  if(z<11.5){H=vec3(0.,side>0.?1.10:.98,.34);vec3 m=vec3(0.);stroke(H,m,w);}
  else if(z<12.5){
    float a=side<0.?mix(mix(-.4,-3.05,smoothstep(.04,.5,w)),-6.1,smoothstep(.5,.95,w)):mix(2.75*smoothstep(0.,.16,w),-.7,smoothstep(.28,.62,w))*(1.-smoothstep(.8,1.,w));
    H=vec3(side*.182,1.625,0.)+.69*normalize(vec3(side*.12,-cos(a),sin(a)));
  }else if(z<13.5)H=mix(vec3(side*.24,1.04,.20),J+pX(vec3(side*.17,-.37,.25),-lean),w);
  else if(z<15.5)H=vec3(side*(.03+.10*abs(sin(t*4.6))),1.40,.36);
  else if(z<16.5){
    float a=smoothstep(0.,.36,w),b=smoothstep(.40,.58,w),c=smoothstep(.58,.95,w);
    H=side<0.?mix(mix(mix(vec3(-.25,1.1,.1),vec3(-.42,1.86,-.34),a),vec3(-.24,2.16,.34),b),vec3(.04,1.12,.42),c):mix(mix(vec3(.25,1.05,.1),vec3(.16,1.72,.62),a),vec3(.30,1.15,-.06),b);
  }else if(z<17.5){float s=smoothstep(0.,.42,w)*(1.-smoothstep(.6,1.,w));H=mix(H,J+pX(vec3(side<0.?-.08:.16,side<0.?-1.02:-.45,side<0.?.46:.30),-lean),s);}
  else if(z<18.5)H=vec3(side*.055,mix(1.32,2.14,w),mix(.42,.30,w));
  else if(z<19.5)H=vec3(side*.40,2.20+.05*sin(t*7.+side),.06);
  else if(z<20.5){if(side<0.)H=vec3(-.17,2.31,.07);}
  else if(side<0.){float a=.25+.75*sin(t*3.2);H=vec3(-.182,1.60,0.)+.68*vec3(sin(a),-.06,cos(a));}
  return H;
}
void reachFor(inout vec3 p,inout vec3 n,float side,vec3 H){
  const float U=.341,F=.36;
  vec3 S=vec3(side*.182,1.625,-.006),to=H-S;
  float d=clamp(length(to),.10,U+F-.004);
  vec3 u=normalize(to),pole=vec3(side*.75,-.45,-.45);
  pole=normalize(pole-u*dot(pole,u));
  float c=clamp((U*U+d*d-F*F)/(2.*U*d),-1.,1.);
  vec3 E=S+U*(u*c+pole*sqrt(1.-c*c)),up=normalize(E-S),lo=normalize(S+u*d-E),E0=vec3(side*.212,1.285,0.);
  float fore=1.-smoothstep(1.225,1.345,p.y),root=smoothstep(1.70,1.60,p.y);
  vec3 a=mix(p,S+aim(p-S,up),root),b=E+aim(p-E0,lo),na=mix(n,aim(n,up),root),nb=aim(n,lo);
  p=mix(a,b,fore);n=normalize(mix(na,nb,fore)+1e-4);
}
void strike(inout vec3 p,inout vec3 n){
  float bone=tag.x,side=tag.z,g=act.y,z=act.z,seed=fract(dyeB.w),y=p.y;
  float sit=max(step(.5,z)*step(z,1.5),max(step(8.5,z)*step(z,10.5),step(14.5,z)*step(z,15.5))),game=step(10.5,z),still=(1.-smoothstep(.02,.2,g))*(1.-sit)*(1.-game),run=smoothstep(.95,1.3,g);
  bool swung=game>.5&&(z<11.5||(z<12.5&&act.w>.02)||(z>12.5&&z<21.5)),bat=bone>8.5&&bone<9.5,ball=bone>9.5;
  if((bone>7.5&&bone<8.5&&abs(z-6.)>.5)||(bone>6.5&&bone<7.5&&abs(z-3.)>.5)||(bone>5.5&&bone<6.5&&(act.w<.5||game>.5))||(bat&&abs(z-11.)>.5&&abs(z-22.)>.5)||(ball&&!((abs(z-12.)<.5||abs(z-16.)<.5)&&act.w<.5))){p=vec3(0.,1.2,0.);n=vec3(0.,1.,0.);return;}
  vec3 L=legs(1.,act.x,g,sit,still,seed),R=legs(-1.,act.x,g,sit,still,seed);
  vec4 low=game>.5?stoop(z,act.w):vec4(0.);
  L.xy+=low.x*vec2(1.-low.z*2.2,2.-low.z*4.4);R.xy+=low.x*vec2(1.,2.);
  vec2 wide=vec2(low.y+low.z,low.y);
  float drop=min(stand(L)+.93*(1.-cos(wide.x)),stand(R)+.93*(1.-cos(wide.y))),swing=g*sin(act.x);
  float turned=0.;
  if(game>.5&&z<11.5){float q=fract(act.w);turned=(-.30*smoothstep(.02,.34,q)+.75*smoothstep(.38,.62,q))*(1.-smoothstep(.8,1.,q));}
  float upper=smoothstep(.98,1.5,y),bow=smoothstep(.98,1.32,y);
  if(bone>1.5&&bone<2.5){
    vec3 l=side>0.?L:R;
    TURN(vec3(side*.1,.085,-.005),pX,(l.z-l.x+l.y)*(1.-smoothstep(.08,.17,y)))
    TURN(vec3(side*.1,.555,0.),pX,-l.y*(1.-smoothstep(.47,.64,y)))
    TURN(vec3(side*.095,1.02,0.),pX,l.x*(1.-smoothstep(.90,1.10,y)))
    TURN(vec3(side*.095,1.02,0.),pY,side*(.15*sit+.16*still))
    if(game>.5){float a=side>0.?wide.x:wide.y;TURN(vec3(side*.095,1.02,0.),pZ,side*a*(1.-smoothstep(.90,1.10,y)))}
    TURN(vec3(0.),pY,-.09*swing)
  }else if(bone>3.5&&bone<4.5){
    // A kameez follows both legs, a beat behind them.
    float d=max(0.,1.05-y);
    vec3 l=legs(1.,act.x-d*.7,g,sit,still,seed),r=legs(-1.,act.x-d*.7,g,sit,still,seed);
    vec2 a=fall(l,d),b=fall(r,d),own=mix(b,a,smoothstep(-.13,.13,p.x));
    float f=smoothstep(-.05,.05,p.z),out_=mix(own.x,mix(min(a.x,b.x),max(a.x,b.x),f),.78);
    vec3 seat=mix(vec3(p.x,.94-.05*d,-.13-.05*d),vec3(p.x*1.05,1.05+.075*smoothstep(0.,.12,d)-max(0.,d-.40)*1.1,.03+min(d,.52)),f);
    n=normalize(mix(pX(n,out_/max(d,.25)*.7),mix(vec3(n.x,-.3,-1.),vec3(n.x*.6,1.,.25),f),sit));
    p=mix(vec3(p.x*(1.+.12*g*d),p.y+own.y*.6,p.z+out_),seat,sit);
    TURN(vec3(0.),pY,-.09*swing)
  }else{
    float lean=-(.03*g+.17*run+.10*step(6.5,z)*step(z,7.5)+.03*step(1.5,z)*step(z,2.5)*sin(act.x*.4));
    if(game>.5)lean=low.w-(.03*g+.17*run)*(1.-step(11.5,z)*step(z,12.5)*step(.02,act.w));
    if(bat&&z<11.5){stroke(p,n,act.w);upper=1.;bow=1.;}
    else if(ball&&swung){p+=hand(-1.,z,act.w,act.x,low.w)-vec3(-.218,.925,.02);upper=1.;bow=1.;}
    else if(bone>2.5&&bone<3.5&&swung){reachFor(p,n,side,hand(side,z,act.w,act.x,low.w));upper=1.;bow=1.;}
    else if((bone>2.5&&bone<3.5)||(bone>6.5&&bone<7.5)||bat||ball){
      // A bat that is carried hangs from the right hand and points ahead.
      if(bat){p+=vec3(-.218,.93,.02)-vec3(0.,1.06,.34);side=-1.;TURN(vec3(-.218,.93,.02),pX,.95)y=1.;}
      vec4 a=arms(side,g,game>.5?0.:z,seed,game>.5?0.:act.w);
      float fore=1.-smoothstep(1.215,1.355,y),root=1.-.55*smoothstep(1.60,1.69,y);
      vec3 E=vec3(side*.212,1.285,0.),S=vec3(side*.182,1.625,-.006);
      TURN(E,pX,a.w*fore)
      TURN(E,pY,-a.z*side*fore)
      TURN(S,pZ,a.y*side*root)
      TURN(S,pX,a.x*root)
      upper=1.;bow=1.;
    }else if((bone>.5&&bone<1.5)||(bone>7.5&&bone<8.5)){
      float w=smoothstep(1.66,1.79,y),carry=step(5.5,z)*step(z,6.5);
      float nod=z>2.5&&z<3.5?-.40:z>6.5&&z<7.5?-.30:z>1.5&&z<2.5?.07*sin(act.x*1.3):.10*run;
      float yaw=(still+sit*.8)*(1.-carry)*.60*sin(act.x*.17+seed*40.)*step(.3,seed);
      if(game>.5){nod=-low.w*.85;yaw=z<11.5?1.15-turned*.8:0.;}
      TURN(vec3(0.,1.73,-.008),pX,nod*w)
      TURN(vec3(0.,1.73,-.008),pY,yaw*w)
      upper=.37;bow=1.;          // the head stays level while the shoulders turn
    }else if(bone>4.5&&bone<5.5){
      float w=clamp((1.62-y)*1.15,0.,1.),b=step(p.z,0.);
      p.z+=w*w*mix(.06*g,-(.12*g+.26*run),b)+.025*w*sin(act.x*2.-w*3.)*(g+.2);
      p.x+=.03*w*sin(act.x-w*2.4)*(g+.35);
      p.y+=run*w*w*.16*b;
      p.y=mix(p.y,max(p.y,1.02),sit);
      upper=1.;bow=1.;
    }else if(bone>5.5){upper=1.;bow=1.;}
    TURN(vec3(0.),pY,mix(-.09,.15,upper)*swing)
    TURN(vec3(0.),pY,turned*bow)
    TURN(vec3(0.,1.02,0.),pX,lean*bow)
  }
  p.y+=run*.06*max(0.,cos(2.*act.x+.6))-drop;
  p.x+=-.016*g*cos(act.x)+still*(seed>.5?-.028:.028)*smoothstep(.12,1.,y);
}
#endif
`;
const DRESS = /* glsl */ `
#ifdef USE_INSTANCING
  vec3 posedAt=position,posedN=normal;
  strike(posedAt,posedN);
#endif
`;
const PAINT_ON = /* glsl */ `
#ifdef USE_INSTANCING
  transformed=posedAt;
  float dye_=tag.y;
  dress=dye_<.5?dyed(dyeA.x):dye_<1.5?dyed(dyeA.y):dye_<2.5?dyed(dyeA.z):dye_<3.5?dyed(dyeA.w):dye_<4.5?dyed(dyeB.x):dye_<5.5?vec3(.105,.050,.030):dye_<6.5?vec3(.80,.70,.55):dye_<7.5?vec3(.020,.020,.026):dye_<8.5?dyed(dyeB.y):vec3(.42,.018,.026);
  dressTrim=dye_>7.5?dyed(dyeB.x):dyed(dyeB.y);
  dressIs=vec4(tag.w,fract(dyeB.w),floor(dyeB.w),dyeB.z);
  dressAt=uv;
  dressRun=(viewMatrix*modelMatrix*vec4(mat3(instanceMatrix)*vec3(posedN.z,0.,-posedN.x),0.)).xyz;
#endif
`;

const LOOK = /* glsl */ `
flat varying vec3 dress,dressTrim;
flat varying vec4 dressIs;
varying vec2 dressAt;
varying vec3 dressRun;
uniform sampler2D faces;
float dRand(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dLine(float d,float w){float px=fwidth(d)+1e-5;return 1.-smoothstep(w-px*.6,w+px*.6,abs(d));}
// Creases: tapered strokes that run along q.y. Ink in x, tilt of the cloth in y.
vec2 dCrease(vec2 q,float gap,float run,float much,float seed){
  float x=q.x/gap,px=fwidth(x)+1e-4,c=floor(x),off=dRand(vec2(c,seed*53.)),y=q.y/run+off*7.,k=floor(y);
  float t=fract(y),w=smoothstep(0.,.3,t)*smoothstep(1.,.5,t)*step(1.-much,dRand(vec2(c+17.,k+seed*91.)));
  float f=fract(x)-.5+.16*sin(y*6.28+off*9.);
  return vec2((1.-smoothstep(.05*w,.05*w+px,abs(f)))*step(.06,w)*smoothstep(1.2,.5,px),w*(f>0.?1.:-1.)*(1.-smoothstep(0.,.44,abs(f))));
}
`;
const CLOTH = /* glsl */ `
float k_=floor(dressIs.x+.5),seed_=dressIs.y,print_=dressIs.z,away_=length(vViewPosition),slope_=0.,mark_=0.;
float near_=1.-smoothstep(16.,52.,away_),close_=1.-smoothstep(7.,20.,away_);
vec3 c_=dress;
vec2 u_=dressAt,crease_=vec2(0.);
inkWarm=.55;inkLine=away_<24.?3.:2.;inkPen*=near_;
inkOwn=vec2(u_.x*1.25+seed_*7.,u_.y)*1.6;
if(k_<2.5&&print_>3.5){
  // Printed cloth. The pattern settles into a plain tint before it can shimmer.
  vec2 q=vec2(u_.x*1.24,u_.y);
  float m=0.,mean=.2,fade;
  if(print_<4.5){float s=q.x/.048;fade=fwidth(s);m=1.-smoothstep(.0,fade+.02,abs(fract(s)-.5)-.13);mean=.27;}
  else if(print_<5.5){vec2 g=q/.062;g.x+=.5*mod(floor(g.y),2.);fade=fwidth(g.y);vec2 f=fract(g)-.5;f.y*=.72;m=1.-smoothstep(0.,fade+.03,length(f)-.15);mean=.10;}
  else if(print_<6.5){vec2 g=q/.07;fade=fwidth(g.y);vec2 f=abs(fract(g)-.5);m=max(1.-smoothstep(0.,fade+.02,f.x-.07),1.-smoothstep(0.,fade+.02,f.y-.07))*.75;mean=.2;}
  else{vec2 g=q/.095;g.x+=.5*mod(floor(g.y),2.);fade=fwidth(g.y);vec2 f=fract(g)-.5;float r=length(f);m=1.-smoothstep(0.,fade+.03,r-.21-.08*cos(atan(f.y,f.x)*5.));m*=smoothstep(.05,.09+fade,r);mean=.18;}
  c_=mix(c_,dressTrim,mix(m,mean,smoothstep(.25,.8,fade)));
}
if(k_==0.){
  crease_=dCrease(vec2(u_.x*1.2+(u_.y-1.3)*sign(u_.x)*.38,u_.y),.058,.27,.40,seed_)*smoothstep(1.66,1.55,u_.y);
  if(print_<3.5){
    // Placket and buttons.
    float x=u_.x*1.2,in_=step(1.36,u_.y);
    mark_=max(dLine(abs(x)-.017,.0016)*in_,dLine(length(vec2(x,mod(u_.y-1.385,.09)-.045)),.0055)*in_)*close_;
  }else{
    // Needlework round the neck.
    float x=abs(u_.x)*1.2,yoke=step(x,.055-.02*step(u_.y,1.47))*step(1.43,u_.y);
    float work=.5+.5*sin(u_.y*300.)*sin(x*330.);
    c_=mix(c_,dressTrim,yoke*mix(.55,step(.42,work),close_));
    mark_=dLine(x-.055,.002)*step(1.47,u_.y)*close_;
  }
}else if(k_==1.){
  crease_=dCrease(vec2(u_.x*1.4,u_.y),.072,.62,.62,seed_);
  if(print_>3.5){
    float band=step(u_.y,.070);
    c_=mix(c_,dressTrim,band*mix(.7,step(.35,abs(fract(u_.x*38.)-.5)*2.*.8+step(u_.y,.022)+step(.058,u_.y)),close_));
    mark_=dLine(u_.y-.072,.0022)*near_;
  }else mark_=dLine(u_.y-.024,.0016)*.7*close_;
  if(!gl_FrontFacing){c_*=.55;inkOcc=.35;}
}else if(k_==2.){
  crease_=dCrease(vec2(u_.y+.05*sin(u_.x*6.28+seed_*9.),u_.x*.4),.046,.20,.42,seed_);
  if(print_>3.5)c_=mix(c_,dressTrim,step(u_.y,1.10));
  mark_=dLine(u_.y-(print_>3.5?1.10:1.075),.0018)*close_;
  if(!gl_FrontFacing)inkOcc=.8;
}else if(k_==3.){
  crease_=dCrease(vec2(u_.x*.78,u_.y),.050,.36,.66,seed_);
  float low=smoothstep(.30,.13,u_.y);
  mark_=dLine(fract(u_.x*17.+.2*sin(u_.y*40.))-.5,.05)*low*close_*.8;
  slope_+=low*(fract(u_.x*17.)-.5)*1.2;
  inkOcc=.42*smoothstep(.44,.62,u_.y);
}else if(k_==4.){
  float bends=smoothstep(.10,.04,abs(u_.y-.55))+smoothstep(.12,.05,abs(u_.y-.14));
  crease_=dCrease(vec2(u_.y+.06*sin(u_.x*6.28+seed_*9.),u_.x*.5),.050,.24,.30+.5*bends,seed_);
  mark_=dLine(abs(u_.x)-.25,.004)*.7*close_;
  inkOcc=.30*smoothstep(.62,.80,u_.y);
}else if(k_==5.){
  inkOcc=.5*smoothstep(1.71,1.765,u_.y)*step(u_.y,1.83);inkPen*=.4;
  // Fingers.
  mark_=dLine(fract((abs(u_.x)-.25)*13.)-.5,.055)*step(abs(abs(u_.x)-.25),.115)*step(u_.y,.952)*step(.862,u_.y)*close_*.8;
}else if(k_==6.){
  inkLine=1.;inkPen*=.35;
  if(u_.x>0.&&u_.x<1.&&u_.y>0.&&u_.y<1.){
    float f=floor(dressIs.w+.5);
    vec4 d=texture2D(faces,vec2((mod(f,4.)+u_.x)*.25,1.-(floor(f*.25)+1.-u_.y)*.5),-.6);
    c_=mix(c_,vec3(.42,.075,.075),d.b*.75);
    c_=mix(c_,vec3(.86,.80,.70),d.g);
    c_=mix(c_,vec3(.016,.012,.014),d.r);
  }
}else if(k_==7.){
  float s=u_.x*46.+4.*sin(u_.y*23.+u_.x*9.);
  mark_=dLine(fract(s)-.5,.06)*.55*close_;
  float shine=1.-smoothstep(.004,.016,abs(u_.y-1.992-.010*sin(u_.x*70.)-.006*sin(u_.x*31.)));
  c_=mix(c_,c_*2.6+vec3(.05,.045,.05),shine*.65);
  inkPen=0.;
}else if(k_==8.){
  bool hung=u_.y<1.001&&abs(u_.x)>.0;
  if(u_.y<1.001){
    crease_=dCrease(vec2(u_.x*.12,u_.y),.034,.55,.62,seed_);
    float edge=step(.80,abs(u_.x))+step(.93,u_.y);
    c_=mix(c_,dressTrim,min(1.,edge)*.92);
    mark_=max(dLine(abs(u_.x)-.80,.012),dLine(u_.y-.93,.004))*near_*.8;
  }else{
    crease_=dCrease(vec2(u_.x*1.3+u_.y*.42,u_.y),.062,.34,.60,seed_);
    c_=mix(c_,dressTrim,step(u_.y,1.462)*.92);
  }
  if(!gl_FrontFacing){c_*=.6;inkOcc=max(inkOcc,.25);}
}else if(k_==9.){
  float s=u_.y*36.+u_.x*3.4+.35*sin(u_.x*12.6+seed_*9.),f=fract(s)-.5;
  mark_=dLine(f,.055)*.85*near_;slope_=0.;
  c_*=mix(1.,.86+.28*(f+.5),near_);
}else if(k_==11.){
  crease_=dCrease(vec2(u_.x*1.2+(u_.y-1.25)*sign(u_.x)*.3,u_.y),.070,.30,.32,seed_);
  float x=abs(u_.x)*1.2;
  mark_=max(dLine(u_.y-1.17,.0026)*step(.085,x)*step(x,.17),dLine(u_.y-1.47,.0022)*step(.085,x)*step(x,.14)*step(u_.x,0.))*near_;
  mark_=max(mark_,(1.-smoothstep(.0055,.0075,length(vec2(x-.034,mod(u_.y-1.02,.078)-.039))))*step(1.03,u_.y)*step(u_.y,1.42)*close_);
  if(!gl_FrontFacing){c_*=.5;inkOcc=.5;}
}else if(k_==12.){
  inkGloss=.30;
}else if(k_==14.){
  float s=u_.x*8.+.095;
  c_*=mod(floor(s),2.)<1.?1.:.78;mark_=dLine(fract(s)-.5,.012)*near_*.0;
  if(!gl_FrontFacing){c_*=.45;}
}else if(k_==15.){
  float b=min(abs(u_.y-1.16),abs(u_.y-1.33)),v=abs(abs(u_.x)*1.2-.12)+step(u_.y,1.33);
  float strip=max(step(b,.026),step(v,.024));
  c_=mix(c_,vec3(.74,.72,.62),strip);
  mark_=max(dLine(b-.026,.002),dLine(v-.024,.002)*step(1.36,u_.y))*near_;
}
mark_=max(mark_,crease_.x*.85*near_);
slope_+=crease_.y;
diffuseColor.rgb=mix(c_,inkInk,mark_);
inkBase=dress;
`;

/** Eight faces drawn with a brush: red holds ink, green the whites, blue the lips. */
function drawFaces() {
  const S = 256, c = document.createElement("canvas");
  c.width = S * 4;
  c.height = S * 2;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "lighter";
  g.lineCap = g.lineJoin = "round";
  type P = [number, number];
  const path = (from: P, ...curves: number[][]) => {
    g.beginPath();
    g.moveTo(...from);
    for (const q of curves) if (q.length === 2) g.lineTo(q[0]!, q[1]!); else g.quadraticCurveTo(q[0]!, q[1]!, q[2]!, q[3]!);
  };
  const pen = (w: number, strong = 1) => { g.lineWidth = w; g.strokeStyle = `rgb(${Math.round(255 * strong)},0,0)`; g.stroke(); };
  const fill = (color: string) => { g.fillStyle = color; g.fill(); };
  const INK = "#f00", WHITE = "#0f0", LIP = "#00f";
  type Face = { woman?: boolean; moustache?: number; beard?: boolean; glasses?: boolean; old?: boolean; smile?: number; brow?: number };
  const faces: Face[] = [
    { moustache: 1, brow: 1 }, { moustache: 0.9, beard: true, brow: 1.1 }, { brow: 0.95, smile: 0.4 }, { moustache: 0.85, glasses: true, brow: 0.9 },
    { woman: true, smile: 0.3, brow: 0.75 }, { woman: true, smile: 0.8, brow: 0.65 }, { woman: true, glasses: true, brow: 0.75, smile: 0.2 }, { old: true, moustache: 1.15, brow: 1.2 },
  ];
  faces.forEach((f, i) => {
    g.save();
    g.beginPath();
    g.rect((i % 4) * S, Math.floor(i / 4) * S, S, S);
    g.clip();
    // One unit is half the width of the head. The chin sits at 0, the crown at 2.5.
    g.translate(((i % 4) + 0.5) * S, (Math.floor(i / 4) + 1) * S);
    g.scale(S / 2, -S * (0.105 / 0.262));
    const smile = (f.smile ?? 0) * 0.05, b = f.brow ?? 1;
    for (const s of [-1, 1]) {
      const X = (x: number) => s * x, ex = 0.405, ey = 1.25;
      const near = (from: P, ...curves: number[][]) => path([X(from[0]), from[1]], ...curves.map((q) => q.map((v, k) => (k % 2 ? v : X(v)))));
      const tall = f.woman ? 1.35 : 1.08;
      near([ex - 0.19, ey - 0.014], [ex - 0.02, ey + 0.14 * tall, ex + 0.19, ey + 0.03], [ex, ey - 0.1, ex - 0.19, ey - 0.014]);
      fill(WHITE);
      // Iris, with a chip of light left out.
      g.beginPath();
      g.ellipse(X(ex - 0.005), ey + 0.02, 0.076, 0.082 * tall, 0, 0, 7);
      g.ellipse(X(ex - 0.005) + 0.024, ey + 0.048, 0.017, 0.02, 0, 0, 7);
      g.fillStyle = INK;
      g.fill("evenodd");
      // Upper lid: the heaviest line in the face.
      near([ex - 0.21, ey - 0.024], [ex - 0.03, ey + (f.woman ? 0.235 : 0.19), ex + 0.21, ey + 0.045], ...(f.woman ? [[ex + 0.27, ey + 0.1], [ex + 0.21, ey + 0.01]] : []), [ex - 0.02, ey + 0.12 * tall, ex - 0.21, ey - 0.024]);
      fill(INK);
      near([ex + 0.0, ey - 0.075], [ex + 0.1, ey - 0.065, ex + 0.17, ey + 0.005]);
      pen(0.016, 0.8);
      near([ex - 0.14, ey + 0.125], [ex + 0.02, ey + 0.225, ex + 0.17, ey + 0.115]);
      pen(0.014, 0.75);
      // Brow.
      near([0.17, 1.455], [0.4, 1.6 + 0.02 * b, 0.66, 1.505], [0.42, 1.575 - 0.075 * b, 0.18, 1.455 - 0.075 * b]);
      fill(INK);
      // Nostril and the wing of the nose.
      near([0.03, 0.705], [0.09, 0.735, 0.125, 0.70]);
      pen(0.028, 0.85);
      if (!f.woman) { near([0.155, 0.85], [0.2, 0.77, 0.15, 0.715]); pen(0.018, 0.7); }
      if (f.old || f.beard || f.moustache) { near([0.19, 0.79], [0.33, 0.68, 0.32, 0.5]); pen(0.018, f.old ? 0.9 : 0.5); }
      if (f.old) {
        for (const k of [0, 1, 2]) { near([0.62, 1.3 - k * 0.045], [0.7, 1.32 - k * 0.075, 0.78, 1.36 - k * 0.1]); pen(0.013, 0.75); }
        near([0.27, 1.13], [0.42, 1.06, 0.56, 1.13]);
        pen(0.016, 0.7);
      }
      // Two strokes under the cheekbone model the face without any shading.
      if (!f.woman) for (const k of [0, 1, 2]) { near([0.6 + k * 0.07, 0.86 - k * 0.02], [0.53 + k * 0.07, 0.74 - k * 0.02]); pen(0.014, 0.6); }
      if (f.moustache) {
        near([0, 0.64], [0.12, 0.7, 0.27, 0.6], [0.38, 0.52, 0.45 * f.moustache, 0.4], [0.3, 0.46, 0.2, 0.505], [0.1, 0.535, 0, 0.525]);
        fill(INK);
      }
      if (f.beard) {
        near([0.985, 1.3], [0.86, 1.12], [0.84, 0.9, 0.6, 0.66], [0.44, 0.5, 0.31, 0.5], [0.3, 0.34, 0.12, 0.3], [0.0, 0.33], [0, -0.2], [0.8, -0.2], [1.1, 0.6], [0.985, 1.3]);
        fill(INK);
        for (let k = 0; k < 9; k++) { const x = 0.34 + k * 0.066, y = 0.52 + k * 0.068; near([x, y], [x + 0.012, y + 0.075]); pen(0.018, 0.9); }
      }
      if (f.glasses) {
        g.beginPath();
        g.ellipse(X(ex), ey, 0.255, 0.215, 0, 0, 7);
        pen(0.03);
        near([0.15, ey + 0.04], [0.07, ey + 0.09, 0, ey + 0.09]);
        pen(0.028);
        near([0.66, ey + 0.04], [0.95, ey + 0.06]);
        pen(0.026);
      }
    }
    // Mouth.
    if (f.woman) {
      path([-0.185, 0.5 + smile], [-0.07, 0.585, 0, 0.555], [0.07, 0.585, 0.185, 0.5 + smile], [0, 0.35, -0.185, 0.5 + smile]);
      fill(LIP);
    }
    path([-0.2, 0.495 + smile * 1.4], [-0.08, 0.5, 0, 0.497], [0.08, 0.5, 0.2, 0.495 + smile * 1.4]);
    pen(f.woman ? 0.02 : 0.026);
    path([-0.075, 0.375], [0, 0.35, 0.075, 0.375]);
    pen(0.02, 0.7);
    if (f.old) for (const k of [0, 1, 2]) { path([-0.34 + k * 0.04, 1.8 + k * 0.085], [0, 1.835 + k * 0.085, 0.34 - k * 0.04, 1.8 + k * 0.085]); pen(0.014, 0.65); }
    g.restore();
  });
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  return map;
}

const faces = { value: null as T.Texture | null };
function pose(shader: T.WebGLProgramParametersWithUniforms) {
  // The shadow pass skips normals, so the figure is posed wherever its position is first needed.
  const lit = shader.vertexShader.includes("#include <beginnormal_vertex>") && !shader.vertexShader.includes("vHighPrecisionZW");
  shader.vertexShader = MOVE + shader.vertexShader
    .replace("#include <beginnormal_vertex>", lit ? DRESS + "\n#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\n objectNormal=posedN;\n#endif" : "#include <beginnormal_vertex>")
    .replace("#include <begin_vertex>", (lit ? "" : DRESS) + "\n#include <begin_vertex>\n" + PAINT_ON);
}
const cloths: (T.MeshStandardMaterial | undefined)[] = [];
let shade: T.MeshDepthMaterial | null = null;
function materials(indoors: boolean) {
  let cloth = cloths[+indoors];
  if (!cloth || !shade) {
    faces.value ??= drawFaces();
    cloth = cloths[+indoors] = inked(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 1 }), { moves: true, own: true, true: true, line: 2, indoors });
    cloth.onBeforeCompile = (shader) => {
      shader.uniforms.faces = faces;
      pose(shader);
      shader.fragmentShader = LOOK + shader.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\n" + CLOTH)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal=normalize(normal+normalize(dressRun+vec3(1e-4))*slope_*.62*near_);");
    };
    cloth.customProgramCacheKey = () => (indoors ? "people-indoors" : "people-ink");
    shade ??= new T.MeshDepthMaterial({ side: T.DoubleSide });
    shade.onBeforeCompile = pose;
    shade.customProgramCacheKey = () => "people-shade";
  }
  return { cloth, shade };
}

/** How many of one kind are drawn at each level, and from how far off the simpler figures take over. */
const ROOM = [150, 150, 40] as const, SWITCH = 30, SMALL = 68;
/** What one person sends to the graphics chip: where they stand (16 numbers), their paints, face and pattern (8), what they do (4). */
const WORDS = 28, MOST = 960;
type Seat = { place: T.InstancedBufferAttribute } & Record<"dyeA" | "dyeB" | "act", T.InterleavedBufferAttribute>;
export class Company {
  /** `indoors`: everyone is close by, and the lamp of each room lights them. */
  constructor(private readonly indoors = false) {}
  readonly group = new T.Group();
  private readonly view = view();
  readonly eye = this.view.eye;
  private readonly sets = new Map<string, { mesh: T.InstancedMesh; room: number; n: number; rows: Float32Array }>();
  private readonly parcel = new Parcel(WORDS, MOST);
  private readonly seats: Seat[] = [];
  private readonly o = new T.Object3D();
  private readonly paints = new Map<string, number>();
  private readonly late = new Set<() => void>();

  private set(look: Look | Player, level: 0 | 1 | 2) {
    const key = look + ["-", "", "+"][level];
    let s = this.sets.get(key);
    if (!s) {
      const cut = figure(look, level), room = ROOM[level], { cloth, shade } = materials(this.indoors);
      const plain = new T.BufferGeometry();
      plain.setAttribute("position", new T.BufferAttribute(cut.position, 3));
      plain.setAttribute("normal", new T.BufferAttribute(cut.normal, 3));
      plain.setAttribute("tag", new T.BufferAttribute(cut.tag, 4));
      plain.setAttribute("uv", new T.BufferAttribute(cut.uv, 2));
      plain.setIndex(new T.BufferAttribute(cut.index, 1));
      const mesh = new T.InstancedMesh(plain, cloth, 1);
      mesh.name = "people-" + key;
      mesh.frustumCulled = false;
      mesh.raycast = () => {};
      mesh.customDepthMaterial = shade;
      mesh.receiveShadow = true;
      // Only the closest figure LOD casts shadows; mid/far LODs are shade receivers only.
      mesh.castShadow = level === 2;
      mesh.count = 0;
      mesh.visible = false;
      this.group.add(mesh);
      this.sets.set(key, (s = { mesh, room, n: 0, rows: new Float32Array(room * WORDS) }));
    }
    return s;
  }
  /** How to read a group that begins at person `at`. The same place always gives the same answer, so the chip is told only when a group has moved. */
  private seat(at: number): Seat {
    const p = this.parcel;
    return (this.seats[at] ??= { place: p.places(at), dyeA: p.read(4, at, 16), dyeB: p.read(4, at, 20), act: p.read(4, at, 24) });
  }
  private paint(hex: string) {
    let v = this.paints.get(hex);
    if (v === undefined) this.paints.set(hex, (v = parseInt(seen(hex).slice(1), 16)));
    return v;
  }
  /** Draw one person this frame. */
  put(x: number, y: number, z: number, yaw: number, size: number, f: Outfit, act: Act) {
    const away = this.indoors ? 0 : Math.hypot(x - this.eye.x, y - this.eye.y, z - this.eye.z);
    // Behind the reader only those whose shadow may show.
    if (away > 26 && !inView(this.view, x, z, 0)) return;
    // Nobody fills the picture with the back of their head.
    if (away < 5 && !this.indoors && Math.hypot(x - this.eye.x, z - this.eye.z) < (stroller.live && Math.hypot(stroller.x - this.eye.x, stroller.z - this.eye.z) > 1 ? 1.8 : 0.7)) return;
    let s = this.set(f.look, away < SWITCH ? 2 : away < SMALL ? 1 : 0);
    if (s.n >= s.room) { if (away >= SWITCH) return; s = this.set(f.look, 1); if (s.n >= s.room) return; }
    const at = s.n++ * WORDS, r = s.rows, o = this.o, k = size * PERSON_SCALE, wide = f.build ?? 1;
    o.position.set(x, y, z);
    o.rotation.set(0, yaw, 0);
    o.scale.set(k * wide, k, k * wide);
    o.updateMatrix();
    o.matrix.toArray(r, at);
    r[at + 16] = this.paint(f.top); r[at + 17] = this.paint(f.bottom); r[at + 18] = this.paint(f.skin); r[at + 19] = this.paint(f.hair);
    r[at + 20] = this.paint(f.accent); r[at + 21] = this.paint(f.trim ?? "#e8d3b4"); r[at + 22] = f.face ?? 0; r[at + 23] = (f.print ?? 0) + Math.min(0.999, Math.max(0.001, f.seed ?? 0.4));
    // Far off, nobody carries a basket.
    r[at + 24] = act.phase % 6283.185; r[at + 25] = act.stride; r[at + 26] = act.pose === 6 && away >= SMALL ? 0 : act.pose ?? 0; r[at + 27] = act.part ?? (act.umbrella ? 1 : 0);
  }
  /** Run after everything has moved, just before the people are drawn. */
  last(f: () => void) {
    this.late.add(f);
    return () => void this.late.delete(f);
  }
  flush(camera: T.Camera) {
    for (const f of this.late) f();
    const { parcel } = this;
    let first = 0;
    for (const s of this.sets.values()) {
      const { mesh, rows } = s, n = Math.min(s.n, MOST - first);
      s.n = 0;
      mesh.count = n;
      mesh.visible = n > 0;
      if (!n) continue;
      parcel.rows.set(rows.subarray(0, n * WORDS), first * WORDS);
      const { place, dyeA, dyeB, act } = this.seat(first);
      mesh.instanceMatrix = place;
      mesh.geometry.setAttribute("dyeA", dyeA).setAttribute("dyeB", dyeB).setAttribute("act", act);
      first += n;
    }
    if (first) parcel.send(first);
    look(camera, this.view, 0.3);
  }
}
/** Every person in the world, whoever placed them. */
export const people = new Company();
/** Mount once. Draws whoever was put on stage this frame. */
export function People() {
  useFrame(({ camera }) => people.flush(camera), 0.5);
  return <primitive object={people.group} />;
}

/* ---- who wears what ---- */
const SKIN = ["#c98f66", "#b57a52", "#a26c47", "#8a5638", "#d6a27a", "#bd8259"];
const HAIR = ["#1d1a1e", "#231c1c", "#2e2220", "#1a1c22"];
// Kameez and shalwar are usually cut from one cloth.
const SUITS = ["#efe0c2", "#f0e6d0", "#d3b48a", "#46618a", "#2b3a5c", "#312e36", "#74713f", "#4d4c55", "#2f6b6f", "#7a2c34", "#9a948c", "#a65c3c", "#dfe3dc", "#5d7590"];
const VESTS = ["#2a2b35", "#4b3528", "#3d4a35", "#6e2a2e", "#33435f", "#5a4a38"];
const CAPS = ["#8a6a48", "#b89a72", "#4a4038", "#d8c6a4", "#6f6a62"];
const WRAPS = ["#c9402f", "#e6e0d0", "#d9962e", "#2f6b6f", "#b8453f", "#3b4f7d"];
// kameez, shalwar, dupatta, trim
const SETS = [
  ["#b8304a", "#b8304a", "#c93d55", "#e6b04f"], ["#1f7a6a", "#efe0c2", "#d9962e", "#f0dcae"], ["#dc9f2e", "#7a2c34", "#b5303a", "#f3e0b4"], ["#3c4a8c", "#3c4a8c", "#d97a52", "#e9c46a"],
  ["#2a8f93", "#efe0c2", "#c24a6a", "#f0dcae"], ["#c8605f", "#f0e6d0", "#2f6b6f", "#f3e0b4"], ["#5f3f78", "#2e2a3c", "#d9a04a", "#e9c46a"], ["#efe0c2", "#2f6b6f", "#cf5a38", "#b5303a"],
  ["#26304f", "#26304f", "#e8d3b4", "#d9962e"], ["#d2622e", "#efe0c2", "#7a2c4c", "#f3d9a0"], ["#7f8432", "#efe0c2", "#b5303a", "#f0dcae"], ["#2c2a32", "#2c2a32", "#2c2a32", "#b89a72"],
] as const;
const STREET = ["#c9402f", "#e6e0d0", "#2f6b6f", "#dc9f2e", "#3b4f7d", "#4d4c55", "#7f8432", "#a65c3c"];
const DENIM = ["#33435f", "#46618a", "#2a2b35", "#74684f", "#51607a"];
const rnd = (n: number) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); };
const pick = <V,>(list: readonly V[], n: number) => list[Math.floor(rnd(n) * list.length)]!;
/** How often each look turns up on an ordinary street. */
const MIX: [Look, number][] = [["kameez", 0.27], ["sadri", 0.13], ["elder", 0.09], ["dupatta", 0.19], ["braid", 0.12], ["youth", 0.1], ["office", 0.07], ["child", 0.03]];
/** The same number always gives the same person. */
export function outfitFor(seed: number, look?: Look): Outfit {
  let kind = look;
  if (!kind) {
    let r = rnd(seed + 0.37);
    kind = "kameez";
    for (const [l, share] of MIX) { if (r < share) { kind = l; break; } r -= share; }
  }
  const skin = pick(SKIN, seed + 7), hair = pick(HAIR, seed + 11), own = rnd(seed + 23), build = 0.92 + rnd(seed + 31) * 0.2, base = { look: kind, skin, hair, seed: own, build };
  if (kind === "dupatta" || kind === "braid") {
    const [top, bottom, accent, trim] = pick(SETS, seed + 2);
    return { ...base, top, bottom, accent, trim, face: 4 + Math.floor(rnd(seed + 5) * 2.4), print: [0, 4, 5, 5, 7, 7, 6][Math.floor(rnd(seed + 13) * 7)], build: 0.92 + rnd(seed + 31) * 0.14 };
  }
  if (kind === "youth") return { ...base, top: pick(STREET, seed + 2), bottom: pick(DENIM, seed + 5), accent: pick(STREET, seed + 19), trim: "#efe0c2", face: 2 };
  if (kind === "office") return { ...base, top: pick(["#2b3a5c", "#4b3528", "#4d4c55", "#5d5a48"], seed + 2), bottom: pick(["#2a2b35", "#4d4c55", "#74684f"], seed + 5), accent: pick(["#b5303a", "#d9962e", "#2f6b6f"], seed + 17), face: pick([0, 2, 3], seed + 3) };
  if (kind === "worker") return { ...base, top: pick(["#46618a", "#74684f", "#4d4c55"], seed + 2), bottom: "#33435f", accent: pick(["#e07a24", "#d8c22e"], seed + 17), trim: pick(["#e9b43a", "#e6e0d0"], seed + 3), face: pick([0, 1, 2], seed + 3) };
  if (kind === "courier" || kind === "courierCap") return { ...base, top: pick(["#8c3b30", "#2f6b6f", "#3b4f7d", "#74713f", "#5a4a38", "#7a2c4c"], seed + 2), bottom: pick(DENIM, seed + 5), accent: pick(WRAPS, seed + 17), trim: pick(CAPS, seed + 19), face: pick([0, 1, 2, 4, 5], seed + 3), build: 1 };
  if (kind === "child") return { ...base, top: "#e6e8e2", bottom: pick(["#33435f", "#4d4c55", "#6e2a2e"], seed + 5), accent: pick(STREET, seed + 17), trim: "#b5303a", face: pick([2, 5], seed + 3), build: 1 };
  const suit = pick(SUITS, seed + 2), old = kind === "elder";
  return {
    ...base, top: suit, bottom: rnd(seed + 5) < 0.78 ? suit : "#efe0c2", hair: old ? pick(["#e2dbcd", "#c9c2b6", "#8f8a86"], seed + 11) : hair,
    accent: kind === "sadri" ? pick(VESTS, seed + 17) : pick(WRAPS, seed + 17), trim: kind === "sadri" ? pick(CAPS, seed + 19) : old ? pick(["#7a2c34", "#4b3528", "#33435f", "#c7b48c"], seed + 19) : "#d8742c",
    face: old ? 7 : pick([0, 1, 1, 0, 2, 3], seed + 3), print: rnd(seed + 13) < 0.12 ? 4 : 0,
  };
}

/** People standing about in shops and cafés. Each city block lists its own. */
export type Bystander = { x: number; y: number; z: number; yaw: number; seed: number; seated: boolean; /** Chosen for them. Without these the seed decides. */ pose?: number; look?: Exclude<Look, "courier" | "courierCap"> };
const standing = new Map<string, Bystander[]>();
export function register(key: string, people: Bystander[]) {
  standing.set(key, people);
  return () => {
    if (standing.get(key) === people) standing.delete(key);
  };
}
export function bystanders() {
  return standing;
}

const spot = new T.Vector3(), turn = new T.Quaternion(), grow = new T.Vector3(), ahead = new T.Vector3();
/** One person driven by a ref: the player on foot, a shopkeeper, a remote walker. */
export function Person({ outfit, act, size = 1 }: { outfit: Outfit; act?: React.RefObject<Act>; size?: number }) {
  const at = useRef<T.Group>(null), own = useMemo(() => rnd(outfit.look.length + (outfit.seed ?? 0)) * 6, [outfit]);
  useEffect(
    () =>
      people.last(() => {
        const g = at.current;
        for (let o: T.Object3D | null = g; o; o = o.parent) if (!o.visible) return;
        if (!g) return;
        g.updateWorldMatrix(true, false);
        g.matrixWorld.decompose(spot, turn, grow);
        ahead.set(0, 0, 1).applyQuaternion(turn);
        people.put(spot.x, spot.y, spot.z, Math.atan2(ahead.x, ahead.z), size, outfit, act?.current ?? { phase: performance.now() * 0.0014 + own, stride: 0, pose: 2 });
      }),
    [outfit, act, size, own],
  );
  return <group ref={at} />;
}
