import * as T from "three";
import { CLEAR_VIEW, eyeLine, seconds, windStrength } from "@/components/city/Surfaces";
import { inked, page } from "../language";
import { seen } from "../palette";
import { ink3 } from "../land/rock";
import { leafSheet } from "./sheet";

/**
 * How leaves and bark are drawn. A leaf is one of four flat tones: ink-dark,
 * shade, sun, and the yellow of light coming through. Which one it gets depends
 * on its own tilt and on where its clump sits in the crown, so the whole tree
 * reads as one lit mass with ragged edges.
 */
const green = { value: new T.Color(seen("#6f7030")) }, bark = { value: new T.Color(seen("#7d5138")) };

const HEAD = /* glsl */ `
attribute vec4 card;
uniform vec3 leafSun;uniform float seconds,windStrength;
#ifdef LEAF_FAR
  uniform vec4 leafFrom;
#endif
#ifdef LEAF_TURF
  uniform sampler2D inkNoise;
#endif
uniform vec3 inkWood;
varying vec3 vBulk;varying vec4 vCard;varying vec2 vLeaf;varying float vMood,vHigh,vRise,vVeil;
`;
// Finds where a corner stands. Clumps turn to the reader, or to the sun when it throws their shadow.
const PLACE = /* glsl */ `
mat4 plant_=modelMatrix;vec2 turf_=vec2(0.);
#ifdef USE_INSTANCING
  plant_=modelMatrix*instanceMatrix;
#endif
vec3 foot_=plant_[3].xyz;
float wide_=.5*(length(plant_[0].xyz)+length(plant_[2].xyz)),tall_=length(plant_[1].xyz);
vMood=fract(sin(dot(floor(foot_.xz*.5),vec2(12.9898,78.233)))*43758.5453);vHigh=position.y;vRise=position.y*tall_;
// In the old forest one tree takes one tone of air, from the root to the crown.
vVeil=inkWood.x>.003?.93*(1.-exp(-pow(max(0.,distance(foot_.xz,cameraPosition.xz)-24.)*inkWood.z/78.,1.4))):0.;
#ifdef LEAF_TURF
{
  // The same recipe the ground is painted with (see land/soil.ts), a little lighter. Hardly any grows on bare earth.
  // The second clump of a tuft sits on top when there is a flower to carry. Clumps change their drawing by moving on the sheet.
  vec2 at_=foot_.xz,wob_=vec2(texture2D(inkNoise,at_*.0016).a,texture2D(inkNoise,at_*.0016+.37).a)-.5;
  float broad_=texture2D(inkNoise,at_*.0023+wob_*.25).a-.5,clump_=texture2D(inkNoise,at_*.0127+wob_*.1).a-.5,g_=broad_+.24*clump_,h_=clump_-.45*broad_,kind_=floor(instanceColor.g+.5),top_=step(.2,position.x),sprite_=9.;
  vColor.rgb=mix(mix(${ink3("#a0983c")},${ink3("#c0a645")},smoothstep(0.,.05,g_)),${ink3("#83893a")},smoothstep(.03,.06,-g_));
  float keep_=1.-smoothstep(42.,58.,distance(at_,cameraPosition.xz)),bloom_=0.;
  if(kind_<.5){
    keep_*=1.-smoothstep(.13,.17,instanceColor.r+.34*broad_+.12*clump_)*step(.22,vMood);
    // Tall and dry in the drifts, low where the meadow is quiet.
    float easy_=1.-smoothstep(.05,.09,instanceColor.r);
    vColor.rgb=mix(vColor.rgb,mix(${ink3("#d2b35a")},${ink3("#bf9c47")},vMood),smoothstep(.05,.065,h_)*easy_);
    vColor.rgb=mix(vColor.rgb,${ink3("#717d35")},smoothstep(.09,.12,-h_)*easy_);
    keep_*=mix(1.,mix(.62,1.22,smoothstep(-.03,.08,h_)),easy_);
    float f_=texture2D(inkNoise,at_*.0083+.21).a-.54,l_=fract(vMood*9.7);
    if(f_>.034&&easy_>.5&&l_<.62){
      float k_=fract(floor(at_.x/61.+wob_.y*3.)*.38+floor(at_.y/53.+wob_.x*3.)*.27+step(.55,l_)*.4);
      bloom_=1.;
      if(top_>.5)vColor.rgb=k_<.36?${ink3("#c4302f")}:k_<.62?${ink3("#e0a02c")}:k_<.82?${ink3("#f2e4c2")}:${ink3("#48549a")};
    }
  }else if(kind_<1.5){
    // Mustard: a yellow head on green.
    bloom_=1.35;vColor.rgb=top_>.5?mix(${ink3("#ecb62a")},${ink3("#d99c1e")},vMood):${ink3("#74852f")};
  }else if(kind_<2.5){sprite_=13.;vColor.rgb=mix(${ink3("#dcae52")},${ink3("#c68f38")},vMood);}
  else if(kind_<3.5)vColor.rgb=mix(${ink3("#8c9d3a")},${ink3("#738434")},vMood);
  else if(kind_<5.5){sprite_=10.;vColor.rgb=mix(${ink3("#8f9d44")},${ink3("#6c7d36")},vMood);}
  else if(kind_<6.5){sprite_=8.;vColor.rgb=mix(${ink3("#66783a")},${ink3("#526430")},vMood);}
  else vColor.rgb=${ink3("#cda15c")};
  if(bloom_>0.&&top_>.5){sprite_=3.;transformed=vec3(.03,.84,.06);wide_*=.62*bloom_;tall_*=.62*bloom_;}
  turf_=vec2(mod(sprite_,4.)-1.,floor(sprite_*.25)-2.)*.25;
  transformed*=keep_;wide_*=keep_;tall_*=keep_;
}
#endif
float gust_=(1.+windStrength*1.6)*(sin(seconds*1.1+foot_.x*.05+foot_.z*.04)+.45*sin(seconds*2.3+foot_.z*.09+position.x*7.));
#ifdef LEAF_LOW
  transformed.x+=.05*gust_*position.y*step(0.,card.y);
#else
  transformed.xz+=vec2(.0085,.0040)*gust_*position.y*position.y;
#endif
vec3 site_=(plant_*vec4(transformed,1.)).xyz;
vec4 mvPosition=viewMatrix*vec4(bendWorld(site_),1.);
if(card.z<.5){
  vec2 corner_=card.xy*mix(wide_,tall_,.5);
  #ifdef LEAF_LOW
    // Low plants stay on the ground when you look down at them.
    vec3 up_=normalize(mix(vec3(0.,1.,0.),viewMatrix[1].xyz,.72));
  #else
    vec3 up_=vec3(0.,1.,0.);
  #endif
  vec3 off_=vec3(corner_.x,0.,0.)+up_*corner_.y;
  // A clump has a belly: it stands a little in front of the limb it grows on.
  off_.z+=abs(corner_.x)*.42;
  mvPosition.xyz+=off_;site_+=transpose(mat3(viewMatrix))*off_;
}
inkSite=site_;
vBulk=normalize(mat3(plant_)*normal);vCard=card;vLeaf=uv+turf_;
gl_Position=projectionMatrix*mvPosition;
#ifdef LEAF_STEM
  // The giants of the forest let light through, so only the wood throws a shadow.
  if(card.z<.5)gl_Position=vec4(0.,0.,-2.,1.);
#endif
#ifdef LEAF_FAR
  // Someone else draws this one with more care.
  if(distance(foot_,leafFrom.xyz)<leafFrom.w)gl_Position=vec4(0.,0.,-2.,1.);
#endif
`;
// The shade of other things falls on a tree from just outside its own crown.
const SHADE = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
{
  bool wood_=card.z>.5&&card.z<1.5;
  #ifdef LEAF_LOW
    vec3 spot_=foot_+vec3(0.,tall_*.5,0.)+leafSun*.4;
  #else
    vec3 spot_=wood_?site_+vBulk*.05:foot_+vec3(0.,tall_*.6,0.)+vBulk*wide_*.42+leafSun*max(wide_,tall_)*.46;
  #endif
  vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(bendWorld(spot_),1.);
}
#endif
`;
const DRAW = /* glsl */ `
uniform sampler2D leafMap;uniform vec3 leafGreen,leafBark;
varying vec3 vBulk;varying vec4 vCard;varying vec2 vLeaf;varying float vMood,vHigh,vRise,vVeil;
float barkRand(float n){return fract(sin(n*91.7+13.1)*43758.5453);}
// The bark of a giant: long plates with deep furrows between them. Moss climbs from the roots.
vec3 inkBark(vec3 paint,vec3 N,vec3 L,float facing,float open,float in_){
  float y=inkSite.y,u=vCard.x,sway=(texture2D(inkNoise,vec2(u+vMood,y*.0137)).a-.54)*5.,q=u*11.+sway,pw=max(fwidth(q),1e-4);
  float c=mod(floor(q),11.),f=fract(q),k=barkRand(c+vMood*31.),near=1.-smoothstep(.12,.40,pw),grit=texture2D(inkNoise,vec2(u*2.,y*.081)).a-.54;
  float wide=.035+.24*smoothstep(.50,.68,texture2D(inkNoise,vec2(c*.137+vMood,y*.031)).a+grit*.25),edge=min(f,1.-f);
  float furrow=1.-smoothstep(wide-pw*.6,wide+pw*.6,edge);
  // Plates break across, each in its own places and never quite level.
  float b=y*(.13+.12*k)+k*9.+(f-.5)*.42,bw=max(fwidth(b),1e-4),crack=1.-smoothstep(.014,.014+bw*1.2,min(fract(b),1.-fract(b)));
  float tick=1.-smoothstep(.010,.010+bw*1.2,abs(fract(b*3.+k)-.5)),piece=barkRand(floor(b)+c*7.);
  // Moss grows where the sun does not reach, thick at the foot and torn at the edge.
  float moss=in_*smoothstep(-.03,.03,.92-vRise/(2.2+6.5*barkRand(vMood*17.))+(texture2D(inkNoise,vec2(u*1.+vMood,y*.045)).a-.54)*2.6-.30*facing+grit*.8);
  paint=mix(paint*(.86+.30*piece),mix(${ink3("#5d702d")},${ink3("#7b8a33")},step(.0,grit+.02)),moss);
  // Every plate is a little rounded, so its own edge turns to the light.
  float t=facing+dot(vec3(N.z,0.,-N.x),L)*(f-.5)*1.25*near*(1.-moss*.6)+(piece-.5)*.22*near;
  vec3 shade=paint*mix(inkBounce,inkShade,.45)+inkInk*.10,sun=paint*inkSun;
  vec3 col=mix(shade*.66+inkInk*.06,shade,smoothstep(-.34,-.30,t));
  // The side towards the sun catches light even in the shade, brightest along its edge.
  col=mix(col,mix(shade,paint*inkGlow,.62),smoothstep(.26,.30,t));
  col=mix(col,paint*inkGlow*vec3(1.22,1.12,.96),smoothstep(.66,.70,t));
  col=mix(col,sun,smoothstep(.10,.14,t)*open);
  col=mix(col,sun*vec3(1.26,1.18,1.02),smoothstep(.70,.74,t)*open);
  float line=max(furrow,max(crack,tick*step(.72,piece)*.6)*step(wide,edge)*.80)*near*(1.-.62*moss);
  return mix(col*(1.-.14*(1.-near)),inkInk,line*.90);
}
float leafPen_=0.,leafWood_=0.,leafPetal_=0.;vec3 leafTilt_=vec3(0.,0.,1.);
vec3 inkDraw(vec3 paint,vec3 P,vec3 N,vec3 V,vec3 L,float facing,float open,float away){
  // Under the roof of the old forest only the pools of light are in the sun. Crowns stand in it themselves.
  float in_=inkWood.y>.5?smoothstep(.35,.62,inkForest(inkSite.xz)):0.;
  if(in_>.01){
    float roof=inkCanopy(inkSite);
    #ifndef LEAF_LOW
      roof=max(roof,smoothstep(21.,33.,vRise)*(leafWood_>.5?1.:smoothstep(-.10,.34,vBulk.y)));
    #endif
    open*=mix(1.,roof,in_);
  }
  if(leafWood_>.5&&vCard.w<.5)return inkBark(paint,N,L,facing,open,in_);
  if(leafWood_>.5){
    // Bark: long furrows that follow the limb.
    float run=texture2D(inkNoise,vec2(vCard.x*.55+vMood,inkSite.y*.031+vCard.y*.09)).a,fine=texture2D(inkNoise,vec2(vCard.x*1.7,inkSite.y*.07)).a;
    float t=facing+(run-.5)*1.1;
    vec3 dark=paint*mix(inkBounce,inkShade,.5)*.72+inkInk*.22,sun=paint*inkSun;
    vec3 c=mix(dark,sun,smoothstep(.30,.34,t)*open);
    c=mix(c,sun*1.28,smoothstep(.86,.90,t)*open);
    return mix(c,inkInk,max(smoothstep(.545,.565,run)*.75,smoothstep(.60,.62,fine)*.45)*(1.-smoothstep(60.,150.,away)));
  }
  // Light from right behind the reader flattens a drawing, so it is moved to the side.
  vec3 key=(viewMatrix*vec4(L,0.)).xyz;key.z=min(key.z,.30);key.y+=.28;key=normalize(key);
  float mass=dot(vBulk,L),t=dot(leafTilt_,key)*.70+mass*.46+(vMood-.5)*.10;
  // A frond is thin: lit from above, dimmer from below, never black.
  if(vCard.z>1.5)t=.20+.5*vBulk.y*L.y+.46*facing-(gl_FrontFacing?0.:.30);
  // Out of the sun, the open sky still picks out the upper leaves.
  float sky=N.y*.46+vBulk.y*.34-.10;
  float s=mix(sky*.62,t,open);
  vec3 deep=paint*inkShade*vec3(.50,.58,.58)+inkInk*.42,mid=paint*mix(inkBounce,inkShade,.55)*1.12+paint*inkSun*.10;
  vec3 lit=paint*inkSun*vec3(.94,.94,.92),high=paint*inkSun*mix(vec3(1.62,1.34,.80),vec3(1.26,1.20,1.10),leafPetal_)+vec3(.012,.010,0.);
  // Light coming through thin leaves when you look towards the sun.
  float through=smoothstep(.35,.95,dot(-V,L))*open;
  high=mix(high,high*vec3(1.16,1.10,.72),through);t+=.16*through*step(.0,N.y);
  float e=.012;
  vec3 c=mix(deep,mid,smoothstep(-.02-e,-.02+e,s));
  c=mix(c,lit,smoothstep(.36-e,.36+e,t)*open);
  c=mix(c,high,smoothstep(.80-e,.80+e,t)*open);
  float near=1.-smoothstep(34.,92.,away);
  return mix(c,inkInk+c*.12,leafPen_*near*smoothstep(-.10,.10,s)*.82);
}
`;

const COLOUR = /* glsl */ `
vec4 leaf_=texture2D(leafMap,vLeaf);
if(leaf_.a<.5)discard;
clearView(vViewPosition,fract(vMood*7.+vCard.x)-.5);
#include <color_fragment>
leafWood_=step(.5,vCard.z)*step(vCard.z,1.5);leafPen_=leaf_.b;
float mirror_=step(1.5,vCard.w),petal_=vCard.w-2.*mirror_;
inkVeil=vVeil;inkVeilHue=leafWood_>.5?vec3(1.):mix(vec3(.80,1.04,.66),vec3(1.),smoothstep(.45,.90,vVeil));
leafPetal_=petal_*smoothstep(1.7,2.2,diffuseColor.r/max(diffuseColor.g,.001));
vec3 made_=mix(leafGreen,diffuseColor.rgb,petal_)*mix(vec3(.88,1.,.96),vec3(1.14,1.,.82),vMood);
diffuseColor.rgb=mix(made_,leafBark*mix(vec3(.82,.86,.96),vec3(1.12,1.,.88),fract(vMood*5.3)),leafWood_);
inkBase=vec3(.16);inkLine=leafWood_>.5?2.:1.;
vec3 tilt_=vec3((leaf_.rg*255.-128.)/127.,0.);tilt_.x*=1.-2.*mirror_;tilt_.z=sqrt(max(0.,1.-dot(tilt_.xy,tilt_.xy)));leafTilt_=tilt_;`;
const TILT = /* glsl */ `
vec3 bulk_=normalize(mat3(viewMatrix)*vBulk);
vec3 normal=vCard.z<.5?tilt_:vCard.z<1.5?bulk_:normalize(bulk_+.45*vec3(tilt_.xy,0.));
vec3 nonPerturbedNormal=normal;`;

function dress(shader: T.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms, { leafMap: { value: leafSheet() }, leafGreen: green, leafBark: bark, leafSun: { value: page.toSun }, seconds, windStrength, eyeLine });
}
function drawn(low: boolean, from?: T.Vector4, turf = false) {
  const leaf = inked(new T.MeshLambertMaterial({ side: T.DoubleSide }), { true: true, line: 1 });
  leaf.defines!.INK_DRAW = "";
  if (low) leaf.defines!.LEAF_LOW = "";
  if (from) leaf.defines!.LEAF_FAR = "";
  if (turf) leaf.defines!.LEAF_TURF = "";
  leaf.onBeforeCompile = (shader) => {
    dress(shader);
    if (from) shader.uniforms.leafFrom = { value: from };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n" + HEAD)
      .replace("#include <project_vertex>", PLACE)
      .replace("#include <shadowmap_vertex>", SHADE);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <dithering_pars_fragment>", "#include <dithering_pars_fragment>\n" + CLEAR_VIEW + DRAW)
      .replace("#include <color_fragment>", COLOUR)
      .replace("#include <normal_fragment_begin>", TILT);
  };
  leaf.customProgramCacheKey = () => "ink-leaf" + +low + +!!from + +turf;
  return leaf;
}
/** Distant plants of one kind. Those nearer than `from.w` to the point `from.xyz` are left out. */
export const distantLeaf = (from: T.Vector4) => drawn(false, from);
let carpet: T.MeshLambertMaterial | undefined;
/** Loose grass round the reader. It works out its own colour from the ground. */
export const turf = () => (carpet ??= drawn(true, undefined, true));

const kits: { leaf?: T.MeshLambertMaterial; cast?: T.MeshDepthMaterial }[] = [{}, {}, {}];
/** The shared drawing for everything that grows, and the matching one for its shadow. With `stem` only the wood throws one. */
export function foliage(low = false, stem = false) {
  const kit = kits[low ? 1 : stem ? 2 : 0]!;
  if (stem && !kit.leaf) kit.leaf = foliage().leaf;
  if (kit.leaf && kit.cast) return kit as Required<typeof kit>;
  const leaf = kit.leaf ?? drawn(low);
  const cast = new T.MeshDepthMaterial({ side: T.DoubleSide });
  if (low) cast.defines = { LEAF_LOW: "" };
  else if (stem) cast.defines = { LEAF_STEM: "" };
  cast.onBeforeCompile = (shader) => {
    dress(shader);
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n" + HEAD).replace("#include <project_vertex>", PLACE);
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D leafMap;varying vec2 vLeaf;").replace("#include <alphatest_fragment>", "if(texture2D(leafMap,vLeaf).a<.5)discard;");
  };
  cast.customProgramCacheKey = () => "ink-leaf-shadow" + +low + +stem;
  kit.leaf = leaf;
  kit.cast = cast;
  return kit as Required<typeof kit>;
}
