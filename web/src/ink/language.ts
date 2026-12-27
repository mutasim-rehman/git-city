import * as T from "three";
import { paintTable } from "./palette";
import { blankPage, type Page } from "./chapters";
import { CEDARS } from "./land/zones";
import { RESIDENCES } from "@/lib/city/genesis";

/**
 * The drawing language. It replaces the standard lighting of every built-in
 * material with a small set of printed tones: paint in sun, paint in cool shade,
 * and solid ink where light never reaches. Pen strokes model the turn between
 * them. Strokes are fixed to the world, so nothing crawls when the camera moves.
 *
 * Import this module before the first material compiles.
 */

export const page: Page = blankPage();
/** The one landmark the whole city steers by. The air leaves it clearer than the hill it stands on, the way an illustrator would. */
const CROWN = RESIDENCES.find((r) => r.tier === "palace")!;
/** The ground covered by the map of lamplight, the size of a dot, and how heights are packed. See lamplight.ts. */
export const POOLS = { x: -2640, z: -3480, w: 5280, d: 6000, dot: 3, low: -10, span: 318.75 };
export const NO_POOLS = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
NO_POOLS.needsUpdate = true;
/** Uniforms every material shares by reference. Set them once a frame. */
export const inkUniforms = {
  inkNoise: { value: null as T.Texture | null },
  inkTable: { value: null as T.Data3DTexture | null },
  inkSun: { value: page.sun },
  inkShade: { value: page.shade },
  inkBounce: { value: page.bounce },
  inkGlow: { value: page.glow },
  inkInk: { value: page.ink },
  inkHaze: { value: page.haze },
  inkLow: { value: page.low },
  inkMid: { value: page.mid },
  inkTop: { value: page.top },
  /** night, wetness, seconds, stroke strength */
  inkAir: { value: new T.Vector4(0, 0, 0, 1) },
  /** Warm light that lamps throw on whatever is marked as lit by them. */
  inkLamp: { value: new T.Color(0, 0, 0) },
  /** 0 to 1: how many lamps and windows are switched on. Dusk, rain and fog all bring them out. */
  inkOn: { value: 0 },
  /** How hard it rains, how hard it snows. */
  inkFall: { value: new T.Vector2(0, 0) },
  /** Where lamplight falls on the ground. */
  inkPools: { value: NO_POOLS as T.Texture },
  /** For a house cut open: which room is where and what lights it. See components/Cutaway.tsx. */
  inkRooms: { value: NO_POOLS as T.Texture },
  inkHouse: { value: new T.Vector4(0, 0, 1, 1) },
  /** How deep those rooms are, and from where on everything counts as the first room. */
  inkDeep: { value: new T.Vector2(6.21, 999) },
  /** Sunlight that falls straight into a room through its windows. Black when there is none. */
  inkInlet: { value: new T.Color(0, 0, 0) },
  /** The old forest: how much of its air lies round the reader, 1 when it is near enough to need its roof of leaves, and how thick the air is. */
  inkWood: { value: new T.Vector3(0, 0, 1) },
  /** Fog: how much of it there is, and the height at which it has thinned out to a third. */
  inkMist: { value: new T.Vector2(0, 21) },
  inkWoodCool: { value: page.wood },
  inkWoodWarm: { value: page.glade },
  inkToSun: { value: page.toSun },
  /** The North Star: the way to it, and how bright it is. It stands over the mountains, due north, 21 degrees up. */
  inkGuide: { value: new T.Vector4(0, 0.3584, -0.9336, 1) },
  /** The lamps and windows of every room in the homes you can walk into, one column a room (see components/city/Interiors.tsx). */
  inkHomes: { value: NO_POOLS as T.Texture },
  /** Two lamps that move (see Lamp.tsx): place and reach, colour times strength, direction and cone. */
  inkBeamAt: { value: [new T.Vector4(0, 0, 0, 1), new T.Vector4(0, 0, 0, 1)] },
  inkBeamHue: { value: [new T.Vector3(), new T.Vector3()] },
  inkBeamTo: { value: [new T.Vector4(0, -1, 0, -2), new T.Vector4(0, -1, 0, -2)] },
};

export type InkNature = {
  /** The object moves, so world-fixed strokes would swim over it. */
  moves?: boolean;
  /** The material fills `inkOwn` with a position on its own surface, so its strokes travel with it. */
  own?: boolean;
  /** Colours are already from the book. Skip the repainting. */
  true?: boolean;
  /** Line strength: 0 none, 1 light, 2 normal, 3 hero. */
  line?: 0 | 1 | 2 | 3;
  /** Pen strokes: 0 none to 1 full. */
  stroke?: number;
  /** Leaves and cloth: light passes through a little and tones break up. */
  soft?: boolean;
  /** A light source or a sign: shown as painted, never shaded. */
  flat?: boolean;
  /** Lit by the lamp of the room it stands in. */
  indoors?: boolean;
};

/** Say how a material should be drawn. */
export function inked<M extends T.Material>(material: M, nature: InkNature): M {
  material.userData.ink = { ...material.userData.ink, ...nature };
  const d = (material.defines ??= {});
  if (nature.moves) d.INK_MOVES = "";
  if (nature.own) d.INK_OWN = "";
  if (nature.true) d.INK_TRUE = "";
  if (nature.soft) d.INK_SOFT = "";
  if (nature.indoors) d.INK_INDOORS = "";
  if (nature.line !== undefined) d.INK_LINE = nature.line.toFixed(1);
  if (nature.stroke !== undefined) d.INK_STROKE = nature.stroke.toFixed(3);
  material.needsUpdate = true;
  return material;
}

/**
 * Fog lies on the land like water in a bowl. It is thick in the streets and thin on the heights,
 * so towers, ridges and the palace stand out of it, and from the air you look down on a white sea.
 *
 * The air inside the old forest. It is pale towards the sun and cool away from it, and it
 * thickens from tree to tree, so trunks stand in front of each other like cut paper.
 */
export const WOOD_AIR = /* glsl */ `
uniform vec3 inkWood,inkWoodCool,inkWoodWarm,inkToSun;
vec3 inkWoodAir(vec3 to){float l=length(to.xz)*length(inkToSun.xz);return mix(inkWoodCool,inkWoodWarm,smoothstep(-.12,.98,dot(to.xz,inkToSun.xz)/max(l,.001)));}
// Nothing close by is touched. Then every row of trees is paler than the one before it.
float inkWoodVeil(float away){return .93*(1.-exp(-pow(max(0.,away-24.)*inkWood.z/78.,1.4)));}
uniform vec2 inkMist;
// The mean thickness of the fog along the line from the eye to a point. Down in the streets you see
// a hundred steps ahead. From a height you look out over a white sea with towers standing in it.
float inkMistVeil(vec3 eye,vec3 to,float away){
  float high=smoothstep(34.,150.,eye.y),a=exp(-max(eye.y,0.)/inkMist.y),b=exp(-max(to.y,0.)/inkMist.y),rise=max(to.y,0.)-max(eye.y,0.);
  float mean=mix(.10,.02,high)+.92*(abs(rise)<2.?a:(a-b)*inkMist.y/rise);
  return 1.-exp(-max(0.,away-26.)*mean/mix(220.,62.,high));
}
`;

/** Declarations and helpers for any fragment shader that wants to draw in ink. */
export const INK_PARS = /* glsl */ `
#ifndef INK_PARS
#define INK_PARS
uniform sampler2D inkNoise;
uniform sampler3D inkTable;
uniform sampler2D inkPools;
uniform vec3 inkSun,inkShade,inkBounce,inkGlow,inkInk,inkHaze,inkLow,inkMid,inkTop,inkLamp;
uniform vec4 inkAir;
uniform vec2 inkFall;
uniform float inkOn;
uniform vec4 inkBeamAt[2],inkBeamTo[2];
uniform vec3 inkBeamHue[2];
varying vec3 inkSite;      // the true place on the ground, before the city is bent
${WOOD_AIR}
float inkVeil=-1.;         // plants set this, so one tree takes one tone of forest air
vec3 inkVeilHue=vec3(1.);  // and leaves keep some green in it
// How deep a place lies in the old forest, 0 to 1. The same shape as cedars() in land/zones.ts.
float inkForest(vec2 p){return 1.-smoothstep(${CEDARS.in}.,${CEDARS.out}.,length(p-vec2(${CEDARS.x}.,${CEDARS.z}.))+46.*sin(p.x*.021)+38.*cos(p.y*.027));}
// Sun that finds a way down through the crowns: 1 in a pool of light, 0 between them. Everything on
// one ray shares one answer, so a pool climbs from the ground onto a trunk or over a car.
float inkCanopy(vec3 p){
  vec2 s=p.xz-inkToSun.xz/max(inkToSun.y,.34)*(p.y-50.);
  float n=texture2D(inkNoise,s*.0117).a+.34*(texture2D(inkNoise,s*.043+.3).a-.54)+.13*(texture2D(inkNoise,s*.19).a-.54),w=clamp(fwidth(n)*.7,.002,.06);
  return smoothstep(.590-w,.590+w,n);
}
#ifndef INK_LINE
  #define INK_LINE 2.
#endif
#ifndef INK_STROKE
  #define INK_STROKE 1.
#endif
vec3 inkBase=vec3(.5);     // paint before any texture, used to find where two colours meet
float inkLine=INK_LINE;    // how much outline this surface takes, 0 to 3
float inkOcc=0.;           // 0 open air, 1 a hollow filled with ink
float inkWarm=0.;          // lamp light received after dark
float inkOpen=1.;          // 0 where something the shader draws itself throws a shadow
float inkGloss=0.;         // 0 matte, 1 mirror
float inkMirror=0.;        // 1 marks wet ground for the reflection pass
float inkPen=INK_STROKE;
float inkLit=.7;          // how much of the sun this point takes, for the colour of distant air
vec2 inkOwn=vec2(0.);      // where we are on the surface of a moving thing
vec3 inkPaint(vec3 c){
#ifdef INK_TRUE
  return c;
#else
  return texture(inkTable,(pow(clamp(c,0.,1.),vec3(.4545))*31.+.5)/32.).rgb;
#endif
}
// Lamplight that reaches a point, laid in flat tones with a torn edge. A wall looks a little
// way ahead of itself, so the side that faces the lamp takes more than the side that does not.
vec4 inkPoolAt(vec2 at){return textureLod(inkPools,(at-vec2(${POOLS.x.toFixed(1)},${POOLS.z.toFixed(1)}))/vec2(${POOLS.w.toFixed(1)},${POOLS.d.toFixed(1)}),0.);}
vec3 inkPool(vec3 at,vec3 n,float tear){
  vec4 m=inkPoolAt(at.xz+n.xz*2.4);
  float most=max(m.r,max(m.g,m.b)),up=at.y-(m.a*${POOLS.span.toFixed(2)}+(${POOLS.low.toFixed(2)}));
  float p=most*2.*exp(-max(up-3.4,0.)/8.)*smoothstep(-3.4,-1.,up),t=p+tear*min(.26,p*1.1),w=clamp(fwidth(p)*.7,.008,.25);
#ifdef INK_MOVES
  // Something that drives or walks through the light would carry the torn edge along like a stain. There the edge is soft.
  t=p;w=clamp(w,.10,.25);
#endif
  return m.rgb/max(most,.004)*(.13*smoothstep(.10-w,.10+w,t)+.18*smoothstep(.36-w,.36+w,t)+.22*smoothstep(.80-w,.80+w,t));
}
// How wet the ground is here. After sunset shopkeepers throw water in front of their
// shops, so on a clear night the streets of the city keep a few damp patches.
float inkWet(vec3 at){
  float damp=inkAir.x*step(-1.,at.y)*step(at.y,1.6);
  if(damp>.02)damp*=.66*smoothstep(.535,.585,texture2D(inkNoise,at.xz*.021).a+(texture2D(inkNoise,at.xz*.19).a-.54)*.16);
  return max(inkAir.y,damp);
}
// What the two moving lamps send to a point.
vec3 inkBeams(vec3 at,vec3 n){
  vec3 sum=vec3(0.);
  for(int i=0;i<2;i++){
    vec3 d=inkBeamAt[i].xyz-at;float r=length(d),k=max(0.,1.-r/inkBeamAt[i].w),c=inkBeamTo[i].w;
    d/=max(r,.01);
    sum+=inkBeamHue[i]*k*k*smoothstep(c,c+(1.-c)*.42,dot(-d,inkBeamTo[i].xyz))*clamp(dot(n,d)*.7+.3,0.,1.);
  }
  return sum;
}
// Light from a lamp that moves, cut into the same flat tones.
vec3 inkBeam(vec3 sum,float tear){
  float most=max(sum.r,max(sum.g,sum.b)),t=most+tear*min(.36,most*1.3),w=clamp(fwidth(t)*.7,.008,.3);
  return sum/max(most,.004)*(.13*smoothstep(.06-w,.06+w,t)+.22*smoothstep(.24-w,.24+w,t)+.33*smoothstep(.80-w,.80+w,t));
}
// Flat coordinates on whichever plane the surface faces.
vec2 inkPlane(vec3 p,vec3 n){
  vec3 a=abs(n);
  return a.y>max(a.x,a.z)?p.xz:a.x>a.z?p.zy:p.xy;
}
// Pen strokes across q. They keep an even spacing on the page at any distance:
// every second stroke fades out as the surface moves away, so none ever slides.
float inkHatch(vec2 q,vec2 dx,vec2 dy,vec2 across,float want){
  float s=dot(q,across),t=dot(q,vec2(-across.y,across.x));
  float reach=max(length(vec2(dot(dx,across),dot(dy,across))),1e-5);
  float octave=log2(reach*7.),low=floor(octave),blendTo=octave-low;
  float gap=exp2(low),k=s/gap,row=floor(k+.5);
  float keep=mod(row,2.)>.5?1.-blendTo:1.;
  // Every stroke starts and stops, and swells in the middle.
  float run=textureLod(inkNoise,vec2(t/gap*.0105,row*.0713),0.).a;
  float body=smoothstep(.62-want*.55,.80-want*.45,run);
  float wide=(.10+.24*want)*body*keep,soft=.75*reach/gap;
  return (1.-smoothstep(wide-soft*.5,wide+soft*.5,abs(k-row)))*step(.02,wide);
}
#ifdef INK_INDOORS
uniform sampler2D inkRooms;
uniform vec4 inkHouse;     // left edge, foot, columns per unit, storeys per unit
uniform vec2 inkDeep;
uniform vec3 inkInlet;
// The number of the room a point is in, or -1 outside.
#ifdef INK_HOME
// Rooms you can walk into. Every point of them knows its own room.
uniform sampler2D inkHomes;
flat varying float inkCell;
float inkRoomAt(vec3 at){return inkCell-1.;}
vec4 inkRoom(float i,int k){return texelFetch(inkHomes,ivec2(int(i+.5),k),0);}
// Sun through a row of windows, as a patch with the shadow of the bars in it.
float inkSunny(vec3 P,vec3 L,vec4 A,vec4 B,float half_){
  float go=dot(L.xz,B.xy);if(go<.05||A.w<.01)return 0.;
  float s=dot(A.xz-P.xz,B.xy)/go;if(s<0.)return 0.;
  vec3 H=P+L*s-A.xyz;float u=dot(H.xz,vec2(-B.y,B.x)),v=H.y,w=fwidth(u)+fwidth(v)+.004;
  float m=B.w>.01?abs(mod(u+A.w+.5*(B.w-2.*half_),B.w)-.5*B.w):abs(u),in_=(1.-smoothstep(half_-w,half_+w,m))*(1.-smoothstep(B.z-w,B.z+w,abs(v)))*step(abs(u),A.w+.02);
  float bar=min(abs(fract(m/1.15+.5)-.5)*1.15,abs(fract(v/1.3+.5)-.5)*1.3);
  return in_*mix(1.,smoothstep(.05-w,.05+w,bar),1.-smoothstep(.05,.3,w));
}
// The sky seen through the same row: soft light that fades into the room.
float inkSkylit(vec3 P,vec3 N,vec4 A,vec4 B){
  if(A.w<.01)return 0.;
  vec3 d=A.xyz-P;float u=dot(d.xz,vec2(-B.y,B.x));d.xz-=vec2(-B.y,B.x)*clamp(u,-A.w,A.w)*.8;float l=length(d);d/=max(l,.01);
  return clamp(dot(N,d)*.62+.42,0.,1.)*max(0.,1.-l/(6.5+2.4*B.z+A.w));
}
#else
float inkRoomAt(vec3 at){
  vec2 c=floor((at.xy-inkHouse.xy)*inkHouse.zw);
  if(at.z<-.46||at.z>inkDeep.x||c.x<0.||c.x>127.||c.y<0.||c.y>9.)return -1.;
  if(at.z>inkDeep.y)return 0.;
  return texelFetch(inkRooms,ivec2(c),0).r-1.;
}
vec4 inkRoom(float i,int k){return texelFetch(inkRooms,ivec2(int(i+.5),10+k),0);}
#endif
#endif
float inkMark(vec3 base,float line,float mirror){
  float shade=clamp(dot(sqrt(max(base,0.)),vec3(.40,.36,.14))+.10*(base.r-base.b),0.,.97);
  return 2.*(floor(clamp(line,0.,3.)+.5)+4.*mirror)+shade;
}
#endif
`;

const SHADOW = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
// Four steady samples and a firm edge: a cut-paper shadow, never a blur.
#if defined( SHADOWMAP_TYPE_PCF )
float inkCast( sampler2DShadow map, vec2 size, float bias, vec4 at ){
  vec3 c=at.xyz/at.w;c.z+=bias;
  if(c.x<.002||c.x>.998||c.y<.002||c.y>.998||c.z>1.)return 1.;
  vec2 t=1./size;
  float s=texture(map,vec3(c.xy+vec2(-.7,-.25)*t,c.z))+texture(map,vec3(c.xy+vec2(.25,-.7)*t,c.z))
         +texture(map,vec3(c.xy+vec2(.7,.25)*t,c.z))+texture(map,vec3(c.xy+vec2(-.25,.7)*t,c.z));
  return smoothstep(.24,.70,s*.25);
}
#else
float inkCast( sampler2D map, vec2 size, float bias, vec4 at ){
  vec3 c=at.xyz/at.w;c.z+=bias;
  if(c.x<.002||c.x>.998||c.y<.002||c.y>.998||c.z>1.)return 1.;
  return step(c.z,texture2D(map,c.xy).r);
}
#endif
#endif
`;

/** The new lighting. Same names as the original, so later chunks still compile. */
const LIGHT = /* glsl */ `
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
  geometryClearcoatNormal = clearcoatNormal;
#endif
{
  mat3 turn=transpose(mat3(viewMatrix));
  vec3 P=cameraPosition+turn*geometryPosition,N=turn*geometryNormal,V=turn*geometryViewDir;
  float away=length(vViewPosition);
  vec3 full_=inkPaint(diffuseColor.rgb);
  // In the dark the eye loses colour. Only lamps bring it back.
#ifdef INK_MOVES
  // People and cars keep more of theirs, so the eye finds them first.
  vec3 paint=mix(full_,dot(full_,vec3(.36,.50,.14))*vec3(.80,.97,1.28),.16*inkAir.x)*(1.+.30*inkAir.x);
#else
  vec3 paint=mix(full_,dot(full_,vec3(.36,.50,.14))*vec3(.80,.97,1.28),.44*inkAir.x);
#endif
#ifdef INK_INDOORS
  float room_=inkRoomAt(inkSite+N*.08);
  if(room_>-.5)paint=full_;
#endif
#if defined(INK_DRAW) || (defined(INK_MOVES) && !defined(INK_OWN))
  float fray=0.;
#else
  #ifdef INK_OWN
    vec2 q=inkOwn;
  #else
    vec2 q=inkPlane(inkSite,N);
  #endif
  vec2 qx=dFdx(q),qy=dFdy(q);
  float fray=texture2D(inkNoise,q*.23).a-.5;
#endif
  float facing=1.,open=inkOpen;
  vec3 L=vec3(0.,1.,0.);
#if NUM_DIR_LIGHTS > 0
  L=turn*directionalLights[0].direction;
  facing=dot(N,L);
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    #ifdef INK_DRAW
    if(receiveShadow)
    #else
    if(receiveShadow&&facing>-.1)
    #endif
    open*=inkCast(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,vDirectionalShadowCoord[0]);
  #endif
#endif
#if !defined(INK_DRAW) && !defined(INK_INDOORS)
  if(inkWood.y>.5){float roof_=smoothstep(.35,.62,inkForest(inkSite.xz));if(roof_>.01)open*=mix(1.,inkCanopy(inkSite),roof_);}
#endif
#ifdef INK_DRAW
  // Leaves and bark do their own drawing.
  float black=0.;
  vec3 col=inkDraw(paint,P,N,V,L,facing,open,away);
#else
#ifdef INK_SOFT
  float lit=smoothstep(-.16,.10,facing+fray*.7)*open;
  float full=smoothstep(.10,.62,facing+fray*.9);
#else
  // Tones are cut, not blended. Only a slow curve keeps a trace of softness.
  float turn1=facing+fray*.07,turn2=facing+fray*.22,cut1=clamp(fwidth(turn1)*.7,.004,.05),cut2=clamp(fwidth(turn2)*.8,.02,.12);
  float lit=smoothstep(.045-cut1,.045+cut1,turn1)*open;
  float full=.35*smoothstep(.06,.40,turn2)+.65*smoothstep(.25-cut2,.25+cut2,turn2);
#endif
  // Shade is a colour of its own. It cools towards the sky and warms near the ground.
  vec3 shade=paint*mix(inkBounce,inkShade,clamp(N.y*.5+.62,0.,1.))*(1.+.16*N.x-.10*N.z);
  // A thin wash of ink over the shade keeps strong paint from glowing in the dark.
  float grey=dot(shade,vec3(.30,.55,.15));
  shade=mix(shade,vec3(grey)*vec3(.94,.98,1.12),.24)+inkInk*.10;
  // A wall that looks away from the sun looks at walls that stand in it, and takes their
  // light. Only cast shadows and the turn of a round thing keep the deep tone.
  float back_=smoothstep(.03,-.10,facing)*(1.-smoothstep(.30,.75,-N.y))*inkOpen*mix(.70,1.,smoothstep(0.,11.,inkSite.y));
  back_=max(back_,.20*smoothstep(.6,.95,N.y));
#ifdef INK_MOVES
  back_=max(back_,.66*(1.-smoothstep(.45,.85,-N.y)));
#endif
  shade=mix(shade,paint*inkGlow*(1.+.10*N.x-.06*N.z),back_);
  vec3 light=paint*inkSun*mix(.80,1.,full);
  vec3 col=mix(shade,light,lit);
#ifdef INK_HOME
  if(room_>-.5){
    // A room you walk into: its lamps, the sky in its windows, and the sun where it comes through them.
    vec4 A_=inkRoom(room_,0),B_=inkRoom(room_,3),S_=inkRoom(room_,2),C_=inkRoom(room_,9);vec3 H_=inkRoom(room_,1).rgb,G_=inkRoom(room_,4).rgb;
    float day_=1.-inkAir.x,on_=mix(mix(.92,.40,S_.w),1.,max(inkAir.x,inkOn));
    vec3 a_=A_.xyz-inkSite,b_=B_.xyz-inkSite;float ra_=length(a_),rb_=length(b_);a_/=max(ra_,.01);b_/=max(rb_,.01);
    float t1=1.5*max(0.,1.-ra_/A_.w)*clamp(dot(N,a_)*.60+.46,0.,1.)*mix(.62,1.,smoothstep(-.12,.06,a_.y+fray*.10))+fray*.07;
    float t2=1.5*max(0.,1.-rb_/B_.w)*clamp(dot(N,b_)*.62+.44,0.,1.)+fray*.07;
    vec4 W1=inkRoom(room_,5),V1=inkRoom(room_,6),W2=inkRoom(room_,7),V2=inkRoom(room_,8);
    float t3=1.5*max(inkSkylit(inkSite,N,W1,V1),inkSkylit(inkSite,N,W2,V2))+fray*.06;
    float w1=clamp(fwidth(t1)*.7,.004,.06),w2=clamp(fwidth(t2)*.7,.004,.06),w3=clamp(fwidth(t3)*.7,.004,.06);
    float p1=smoothstep(.16-w1,.16+w1,t1),p2=smoothstep(.40-w1,.40+w1,t1),p3=smoothstep(.74-w1,.74+w1,t1);
    float q1=smoothstep(.18-w2,.18+w2,t2),q2=smoothstep(.52-w2,.52+w2,t2);
    float s1=smoothstep(.12-w3,.12+w3,t3),s2=smoothstep(.34-w3,.34+w3,t3),s3=smoothstep(.66-w3,.66+w3,t3);
    float side_=1.+.10*N.x-.07*N.z+.05*N.y;
    vec3 K_=mix(S_.rgb,S_.rgb*.45+inkGlow*.46,day_*(.35+.65*S_.w))*side_;
    shade=paint*K_;grey=dot(shade,vec3(.30,.55,.15));
    shade=mix(shade,vec3(grey)*K_/max(max(K_.r,max(K_.g,K_.b)),.01)*1.3,.18)+inkInk*.07;
    float dim_=on_*mix(1.,.62,day_*S_.w)*mix(1.,.18,inkRoom(room_,1).w);
    col=shade+paint*((H_*(.26*p1+.30*p2+.26*p3)+G_*(.26*q1+.36*q2))*dim_+inkGlow*(.17*s1+.20*s2+.22*s3)*mix(.30,1.,day_));
    float sun_=max(inkSunny(inkSite,inkToSun,W1,V1,C_.x),inkSunny(inkSite,inkToSun,W2,V2,C_.y))*step(.04,dot(N,inkToSun))*day_*(1.-.85*inkAir.y);
    col=mix(col,max(col,paint*inkSun*1.02),sun_);
    lit=max(max(p2,q2*.8),max(s2,sun_));full=max(p3,max(s3,sun_));
  }
#elif defined(INK_INDOORS)
  if(room_>-.5){
    // Indoors the room's own lamps do the work: bright under the shade, dim above it and in the corners.
    vec4 A_=inkRoom(room_,0),B_=inkRoom(room_,3);vec3 H_=inkRoom(room_,1).rgb,K_=inkRoom(room_,2).rgb,G_=inkRoom(room_,4).rgb;
    vec3 a_=A_.xyz-inkSite,b_=B_.xyz-inkSite;float ra_=length(a_),rb_=length(b_);a_/=max(ra_,.01);b_/=max(rb_,.01);
    // Where the sun comes in, the shadow map belongs to the sun and the lamps go without.
    float day_=step(.01,inkInlet.r),in_=day_*smoothstep(.02,.09,facing+fray*.06)*open;open=mix(open,1.,day_);
    float t1=1.55*max(0.,1.-ra_/A_.w)*clamp(dot(N,a_)*.66+.42,0.,1.)*mix(.46,1.,smoothstep(-.12,.06,a_.y+fray*.10))*mix(.42,1.,open)+fray*.09;
    float t2=1.55*max(0.,1.-rb_/B_.w)*clamp(dot(N,b_)*.66+.42,0.,1.)*mix(.6,1.,open)+fray*.09;
    float w1=clamp(fwidth(t1)*.7,.004,.06),w2=clamp(fwidth(t2)*.7,.004,.06);
    float p1=smoothstep(.16-w1,.16+w1,t1),p2=smoothstep(.40-w1,.40+w1,t1),p3=smoothstep(.74-w1,.74+w1,t1);
    float q1=smoothstep(.18-w2,.18+w2,t2),q2=smoothstep(.52-w2,.52+w2,t2);
    shade=paint*K_;grey=dot(shade,vec3(.30,.55,.15));
    shade=mix(shade,vec3(grey)*K_/max(max(K_.r,max(K_.g,K_.b)),.01)*1.4,.30)+inkInk*.10;
    col=shade+paint*(H_*(.24*p1+.32*p2+.30*p3)+G_*(.28*q1+.46*q2));
    lit=max(p2,q2*.8);full=p3;
    col=mix(col,paint*inkInlet*mix(.80,1.,smoothstep(.18,.42,facing+fray*.2)),in_);
    lit=max(lit,in_);full=max(full,in_*.7);
  }
#endif
  // Undersides and hollows go to ink.
  float black=max(inkOcc,.82*smoothstep(.55,.92,-N.y)*(1.-lit));
#ifdef INK_INDOORS
  if(room_>-.5)black=max(inkOcc,
  #ifdef INK_HOME
    .10
  #else
    .40
  #endif
    *smoothstep(.55,.92,-N.y)*(1.-lit));
#endif
  col=mix(col,inkInk+col*.10,black);
#if !defined(INK_MOVES) || defined(INK_OWN)
  float pen=inkPen*inkAir.w*(1.-smoothstep(120.,260.,away))*(1.-black);
  if(pen>.02){
    // Slanted strokes model shade on upright faces, and the turn from light to shade.
    float upright=1.-smoothstep(.55,.85,abs(N.y));
    float want=(1.-lit)*mix(.16,.36,upright)+lit*(1.-full)*.30*upright;
    want*=.55+.9*clamp(fray+.5,0.,1.);
    float h=inkHatch(q,qx,qy,vec2(.819,.574),want);
    col=mix(col,mix(inkInk,col,.42),h*pen*.8);
  }
#endif
#endif
  // Lamps after dark.
#ifdef INK_HOME
  if(room_<-.5)
#endif
  if(inkLamp.r>.01){
    vec3 pool=inkPool(inkSite,N,fray)*inkLamp.r;
    float warm=max(pool.r,max(pool.g,pool.b));
    // Where a lamp shines, its colour takes over from the moon.
    col*=mix(vec3(1.),vec3(.30)+.5*pool/max(warm,.004),min(1.,warm*1.5));
    col+=full_*(inkLamp*inkWarm+pool)*(1.-.7*black);
  }
#ifdef INK_INDOORS
  if(room_<-.5)
#endif
  if(inkBeamHue[0].r+inkBeamHue[1].r>.001){
    vec3 beam_=inkBeam(inkBeams(inkSite,N),fray);
    float warm=max(beam_.r,max(beam_.g,beam_.b));
    col*=mix(vec3(1.),vec3(.30)+.55*beam_/max(warm,.004),min(1.,warm*2.4));
    col+=full_*beam_*(1.-.7*black);
  }
#ifdef INK_MOVES
  // A little of every lamp in the street finds a face or a fender.
  col+=full_*vec3(.20,.135,.075)*inkAir.x*(1.-.8*black);
#endif
#if NUM_POINT_LIGHTS > 0
  {
    PointLight lampLight;IncidentLight from;vec3 sum=vec3(0.);
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
      lampLight=pointLights[ i ];
      getPointLightInfo(lampLight,geometryPosition,from);
      sum+=from.color*clamp(dot(geometryNormal,from.direction)*.7+.3,0.,1.);
    }
    #pragma unroll_loop_end
    col+=full_*inkBeam(sum*.318,fray)*(1.-.7*black);
  }
#endif
#if NUM_SPOT_LIGHTS > 0
  {
    SpotLight beam;IncidentLight from;vec3 sum=vec3(0.);
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
      beam=spotLights[ i ];
      getSpotLightInfo(beam,geometryPosition,from);
      sum+=from.color*clamp(dot(geometryNormal,from.direction)*.7+.3,0.,1.);
    }
    #pragma unroll_loop_end
    col+=full_*inkBeam(sum*.318,fray)*(1.-.7*black);
  }
#endif
#ifdef INK_DRAW
#elif defined(INK_SHINE)
  // The material draws its own reflections, highlights and pen lines.
  col=inkShine(col,paint,P,N,V,L,lit,open,fray,black);
#else
  float gloss=inkGloss;
#ifdef STANDARD
  gloss=max(gloss,max(metalnessFactor*.9,smoothstep(.45,.10,roughnessFactor)));
#endif
#ifdef USE_CLEARCOAT
  gloss=max(gloss,.8*material.clearcoat);
#endif
  if(gloss>.03){
    // Reflections are drawn, not simulated: a dark ground, a hard horizon, a pale sky.
    vec3 R=reflect(-V,N);
    float rim=1.-clamp(dot(N,V),0.,1.),h=R.y+fray*.10;
    vec3 sky=mix(inkLow,inkTop,smoothstep(.10,.75,h));
    vec3 seen=mix(inkInk*1.6+paint*inkBounce*.35,sky,smoothstep(-.015,.03,h));
    float amount=gloss*(.10+.62*rim*rim*rim);
#ifdef STANDARD
    seen*=mix(vec3(1.),paint*1.5+.12,metalnessFactor);
    amount=mix(amount,max(amount,.62),metalnessFactor*.8);
#endif
    col=mix(col,seen,amount*(1.-.6*black));
    float glint=smoothstep(.972,.982,dot(R,L))*open*(1.-inkAir.x*.7);
    col=mix(col,vec3(1.,.97,.90),glint*gloss*.9);
  }
#endif
  reflectedLight.directDiffuse=col;
#ifdef INK_DRAW
  inkLit=clamp(facing*.5+.5,0.,1.)*open;
#else
  inkLit=max(lit*(.55+.45*full),back_*.30);
#endif
#ifdef USE_CLEARCOAT
  material.clearcoat=0.;
#endif
}
`;

const OPAQUE = /* glsl */ `
#ifdef OPAQUE
  diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
  diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );
`;
// The alpha of solid things carries the line data. See inkMark().
const LAST = /* glsl */ `
#if defined( OPAQUE ) && defined( INK_PARS )
  gl_FragColor.a = inkMark( inkBase, inkLine, inkMirror );
#endif
`;

const FOG = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  #ifdef INK_PARS
    if( inkMist.x > .003 ) fogFactor = mix( fogFactor, inkMistVeil( cameraPosition, inkSite, vFogDepth ), inkMist.x );
    float clearAir = smoothstep( 1300.0, 2700.0, fogFar ) * ( 1. - inkMist.x );
    fogFactor *= 1. - .64 * clearAir * step( ${CROWN.y - 6}., inkSite.y ) * ( 1. - smoothstep( 90., 150., distance( inkSite.xz, vec2( ${CROWN.x}., ${CROWN.z}. ) ) ) );
    // Far things turn into cut paper: one warm tone in the sun, one cool tone in the
    // shade. They keep their shape until fog or rain really hides them.
    if( inkWood.x > .003 ){
      vec3 to_ = inkSite - cameraPosition;
      gl_FragColor.rgb = mix( gl_FragColor.rgb, inkWoodAir( to_ ) * inkVeilHue, inkWood.x * ( inkVeil >= 0. ? inkVeil : inkWoodVeil( length( to_ ) ) ) );
    }
    vec3 coolAir = mix( inkHaze, mix( inkHaze, fogColor, mix( .85, .45, clearAir ) ), smoothstep( .45, 1.0, fogFactor ) );
    vec3 warmAir = mix( mix( inkHaze, fogColor, .45 ), fogColor * mix( vec3( 1.0 ), vec3( .97, .86, .76 ), clearAir ), smoothstep( .35, 1.0, fogFactor ) );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( coolAir, warmAir, clamp( inkLit, 0.0, 1.0 ) ), fogFactor * mix( .95, .84, clearAir ) );
  #else
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
  #endif
#endif
`;

let installed = false;
export function installInk(noise: T.Texture) {
  inkUniforms.inkNoise.value = noise;
  inkUniforms.inkTable.value ??= paintTable();
  if (installed) return;
  installed = true;
  const c = T.ShaderChunk;
  c.dithering_pars_fragment = INK_PARS + c.dithering_pars_fragment;
  c.color_fragment = c.color_fragment + "\n#ifdef INK_PARS\n inkBase = diffuseColor.rgb;\n#endif\n";
  c.shadowmap_pars_fragment = c.shadowmap_pars_fragment + SHADOW;
  c.lights_fragment_begin = LIGHT;
  c.lights_fragment_maps = "";
  c.lights_fragment_end = "";
  c.opaque_fragment = OPAQUE;
  c.fog_fragment = FOG;
  c.dithering_fragment = c.dithering_fragment + LAST;

  // Hand the shared uniforms to every material, whatever its own hook does.
  const proto = T.Material.prototype as unknown as Record<string, unknown>;
  type Hook = (this: T.Material, shader: T.WebGLProgramParametersWithUniforms, renderer: T.WebGLRenderer) => void;
  const wrap = (own: Hook): Hook => {
    const hook: Hook = function (shader, renderer) {
      Object.assign(shader.uniforms, inkUniforms);
      own.call(this, shader, renderer);
    };
    // Programs are cached by the text of the hook, so keep the original text.
    hook.toString = () => String(own);
    return hook;
  };
  const plain = wrap(() => {});
  const hooks = new WeakMap<object, Hook>();
  Object.defineProperty(proto, "onBeforeCompile", {
    configurable: true,
    get(this: object) {
      return hooks.get(this) ?? plain;
    },
    set(this: object, own: Hook) {
      hooks.set(this, wrap(own));
    },
  });
}

/** Blended surfaces must not disturb the line data stored in alpha. */
export function protectLines(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const g = gl as WebGL2RenderingContext & { inkGuard?: boolean };
  if (g.inkGuard) return;
  g.inkGuard = true;
  const set = g.blendFuncSeparate.bind(g);
  g.blendFuncSeparate = (a, b, c, d) => {
    const blended = c === g.ONE && (d === g.ONE_MINUS_SRC_ALPHA || d === g.ONE);
    set(a, b, blended ? g.ZERO : c, blended ? g.ONE : d);
  };
}
