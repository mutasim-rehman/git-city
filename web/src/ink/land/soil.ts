import * as T from "three";
import { inked } from "../language";
import { ink3, ROCK } from "./rock";
import { FARM, ZONES } from "./zones";

/**
 * The ground outside the city: banded cliffs, red earth, olive slopes, terraced
 * fields, scrub, sand and snow. Everything is worked out from the true place on
 * the ground, so hills keep their drawing at any distance.
 */
const SOIL = /* glsl */ `
vec3 P_=inkSite,N_=normalize(vLand);
vec2 at_=P_.xz;
float away_=length(vViewPosition),wet_=inkAir.y;
vec2 wob_=vec2(texture2D(inkNoise,at_*.0016).a,texture2D(inkNoise,at_*.0016+.37).a)-.5;
float broad_=texture2D(inkNoise,at_*.0023+wob_*.25).a-.5,clump_=texture2D(inkNoise,at_*.0127+wob_*.1).a-.5,fine_=texture2D(inkNoise,at_*.071).a-.5;
float px_=length(fwidth(at_))*.7+1e-4;
bool turn_=abs(N_.x)>abs(N_.z);
vec3 axis_=turn_?vec3(0.,0.,1.):vec3(1.,0.,0.);
float u_=turn_?at_.y:at_.x,steep_=1.-N_.y;
// Gullies run down every slope and fold it into light and shade.
float fold_=(texture2D(inkNoise,vec2((u_+7.)*.0052,P_.y*.0014+u_*.0007)).a-texture2D(inkNoise,vec2(u_*.0052,P_.y*.0014+u_*.0007)).a)*15.*(1.-smoothstep(700.,1700.,away_))
           +(texture2D(inkNoise,vec2((u_+34.)*.0011,P_.y*.0004+u_*.0002)).a-texture2D(inkNoise,vec2(u_*.0011,P_.y*.0004+u_*.0002)).a)*13.;
N_=normalize(N_-axis_*clamp(fold_,-1.4,1.4)*smoothstep(.05,.30,steep_)*.95);

// On Genesis Heights grass holds on steeper ground, and rock shows only where the hill breaks off.
float estate_=estate(at_);
float high_=smoothstep(190.,430.,P_.y),face_=steep_+.14*clump_+(.20+.95*(1.-smoothstep(.34,.56,steep_)))*broad_+.13*high_-.22*cedars(at_)-(.11-.30*min(0.,broad_))*estate_;
float e_=.010+fwidth(face_)*.5,rocky_=smoothstep(.30-e_,.30+e_,face_),bare_=smoothstep(.150-e_,.150+e_,steep_+.34*broad_+.12*clump_+.05*fine_-.15*estate_);
float level_=length((at_-vec2(-905.,-2220.))*vec2(.88,1.21))<565.?58.:-7.,over_=P_.y-level_;
float ink_=0.,shade_=0.,line_=1.;

// Open slopes: gold where the grass is dry, olive where it is not.
float g_=broad_+.24*clump_+.05*fine_,ge_=.003+fwidth(g_)*.5;
vec3 paint_=mix(${ink3("#8d8838")},${ink3("#a9943b")},smoothstep(.030-ge_,.030+ge_,g_));
paint_=mix(paint_,${ink3("#757a35")},smoothstep(.045-ge_,.045+ge_,-g_));
paint_=mix(paint_,paint_*vec3(.84,1.,.86),estate_);
paint_=mix(paint_,mix(${ink3("#ad7450")},${ink3("#bd8557")},smoothstep(-ge_,ge_,clump_*.6+broad_)),bare_);

// Terraces follow the height of the land, each step its own crop behind a dry stone wall.
float t_=P_.y/2.5+fine_*.22+wob_.x*1.2,tf_=fract(t_),tw_=max(fwidth(t_),1e-4),tk_=floor(t_);
float field_=smoothstep(${FARM.toFixed(2)},${(FARM + 0.02).toFixed(2)},farm(at_)+.5*clump_)*smoothstep(.008,.013,steep_)*(1.-smoothstep(.085,.10,steep_))*smoothstep(5.,8.,over_)*(1.-smoothstep(128.,136.,P_.y))*step(75.,length(at_-vec2(-511.,-2197.)))*(1.-smoothstep(.02,.3,estate_));
if(field_>.01){
  float plot_=floor(u_/44.+landRand(vec2(tk_,9.))*5.),k_=landRand(vec2(tk_,plot_)),seen_=1.-smoothstep(.25,.7,tw_);
  vec3 crop_=k_<.34?${ink3("#d2a443")}:k_<.62?${ink3("#8c943a")}:k_<.78?${ink3("#93624a")}:${ink3("#b3a03e")};
  float wall_=smoothstep(.17+tw_*.5,.17-tw_*.5,tf_);
  crop_=mix(crop_,${ink3("#7c5545")},wall_*seen_);
  ink_=max(landLn(min(tf_,1.-tf_),.035,tw_),landLn(abs(tf_-.17),.022,tw_)*.7)*seen_*field_;
  // Furrows run along the step.
  float r_=fract(t_*7.),rw_=fwidth(t_*7.);
  ink_=max(ink_,landLn(abs(r_-.5),.05,rw_)*(1.-wall_)*(1.-smoothstep(.12,.40,rw_))*.42*field_);
  paint_=mix(paint_,mix(${ink3("#ab9040")},crop_,seen_),field_);
}

// The floor of the old forest: rust-red needles lie deep between carpets of moss. Dark humus shows where the ground was turned.
float cedar_=smoothstep(.40,.45,cedars(at_)*(1.-rocky_)+clump_*.6);
if(cedar_>.01){
  float m_=broad_*.9+clump_*1.1+fine_*.35,me_=.004+fwidth(m_)*.5,d_=texture2D(inkNoise,at_*.031+wob_*.2+.5).a-.54;
  vec3 floor_=mix(${ink3("#a2653a")},${ink3("#8a5133")},smoothstep(.02-me_,.02+me_,d_+fine_*.25));
  floor_=mix(floor_,${ink3("#b97a43")},smoothstep(.05-me_,.05+me_,-d_+fine_*.3));
  floor_=mix(floor_,${ink3("#64752f")},smoothstep(.034-me_,.034+me_,m_));
  floor_=mix(floor_,${ink3("#7f8c35")},smoothstep(.080-me_,.080+me_,m_));
  paint_=mix(paint_,floor_,cedar_);
  // Fallen needles and twigs, close by: short strokes, each its own way.
  if(px_<.10){
    for(int i=0;i<2;i++){
      vec2 g_2=at_/(i==0?.92:1.63)+float(i)*3.7,c_2=floor(g_2),o_2=vec2(landRand(c_2+7.),landRand(c_2+31.));float a_2=o_2.x*6.283,l_2=i==0?.20:.42;
      vec2 q_2=(fract(g_2)-.3-.4*o_2)*(i==0?.92:1.63);q_2=vec2(q_2.x*cos(a_2)+q_2.y*sin(a_2),q_2.y*cos(a_2)-q_2.x*sin(a_2));
      ink_=max(ink_,landLn(abs(q_2.y-.10*q_2.x*q_2.x),.017,px_)*step(abs(q_2.x),l_2)*step(.36,fract(o_2.y*9.))*step(m_,.05)*(1.-smoothstep(.04,.10,px_))*.62*cedar_);
    }
  }
}

// Banded rock, with grass caught on its ledges.
if(rocky_>.01){
  float h_=bedOf(P_),mark_,hollow_;vec2 lean_;
  vec3 rock_=rockFace(h_,u_,texture2D(inkNoise,vec2(u_,P_.y)*.037).a,mark_,lean_,hollow_);
  // It sits on top of each band and hangs over the edge in tufts.
  float b_=(h_+7.*sin(h_*.047)+2.6*sin(h_*.131+1.7))/9.3,bw_=fwidth(b_),row_=floor(b_);
  // Whole stretches of cliff are green and others bare. Stripes show only between the two.
  float lush_=texture2D(inkNoise,vec2(u_*.0021+.6,P_.y*.0049+u_*.0004)).a+.35*(texture2D(inkNoise,vec2(u_*.0117,P_.y*.021)).a-.54);
  float hang_=-.30+1.75*smoothstep(.50,.67,lush_)+.22*(landRand(vec2(floor(u_/17.+row_*.7),row_))-.5)+fine_*.8+clump_*.9+N_.y*.25-.55*high_;
  hang_+=.30*estate_;
  float ledge_=smoothstep(hang_+bw_*.7+.01,hang_-bw_*.7-.01,fract(b_))*(1.-smoothstep(330.,420.,P_.y));
  // Far off only the whole patches are left.
  ledge_=mix(ledge_,smoothstep(.55,.62,hang_)*(1.-smoothstep(330.,420.,P_.y)),smoothstep(.10,.30,bw_));
  // The hill of Genesis Heights is one warm stone, the same as its walls. The beds show as light and shade, not as stripes.
  rock_=mix(rock_,${ink3("#bd9069")}*(.74+.62*dot(rock_,vec3(.4,.4,.2))),.78*estate_);
  rock_=mix(rock_,mix(${ink3("#837f36")},${ink3("#75803a")},estate_),ledge_);mark_*=1.-ledge_*.7;hollow_*=1.-ledge_;
  N_=normalize(N_+(axis_*lean_.x+vec3(0.,lean_.y,0.))*rocky_*(1.-ledge_));
  paint_=mix(paint_,rock_,rocky_);ink_=mix(ink_,mark_,rocky_);shade_=hollow_*rocky_;line_=mix(1.,2.,rocky_);
}

// From further away scrub and trees are dabs of the brush: dark, with a lit side.
float dab_=smoothstep(70.,190.,away_);
if(dab_>.01&&over_>5.){
  vec2 sun_=vec2(0.);
  #if NUM_DIR_LIGHTS > 0
    sun_=normalize((transpose(mat3(viewMatrix))*directionalLights[0].direction).xz+1e-4);
  #endif
  float want_=clamp(.30+.17*wood(at_)+.5*cedars(at_)-.25*field_-.30*rocky_-.5*high_,0.,.92);
  for(int i=0;i<2;i++){
    float size_=i==0?9.5:27.,show_=(i==0?dab_:smoothstep(380.,760.,away_))*(1.-smoothstep(.14,.42,px_/size_));
    if(show_<.02)continue;
    vec2 q_=at_/size_+wob_*2.,c_=floor(q_);
    float id_=landRand(c_+float(i)*31.);
    if(id_>want_)continue;
    vec2 o_=vec2(landRand(c_+3.),landRand(c_+11.)),d_=(fract(q_)-.32-.36*o_)*size_;
    float r_=size_*(.20+.12*fract(id_*37.))*(1.+.8*fine_),l_=length(d_),pw_=px_*.8;
    float in_=smoothstep(r_+pw_,r_-pw_,l_)*show_;
    vec3 leaf_=mix(${ink3("#4a5a2e")},${ink3("#8d8a36")},smoothstep(r_*.86+pw_,r_*.86-pw_,length(d_-sun_*r_*.45)));
    paint_=mix(paint_,leaf_,in_);ink_*=1.-in_;shade_*=1.-in_;
  }
}

// Snow lies where the slope can hold it.
float s_=(P_.y-415.)/240.+broad_*1.1+clump_*.7-steep_*.62+.15,snow_=smoothstep(-.02,.02,s_);
paint_=mix(paint_,${ink3("#f6ecdd")},snow_);ink_*=1.-snow_*.75;shade_*=1.-snow_;

// Sand at the waterline, dark where the waves reach.
float sand_=smoothstep(.4,-.4,over_-4.2-clump_*13.)*(1.-smoothstep(.20,.24,steep_));
paint_=mix(paint_,${ink3("#dfb88b")},sand_);ink_*=1.-sand_;
paint_=mix(paint_,paint_*vec3(.60,.62,.70),smoothstep(.15,-.15,over_-.9-fine_*2.));

// Loose tufts and pebbles where the reader stands.
if(px_<.12&&rocky_<.5){
  vec2 g2_=at_/2.3,c2_=floor(g2_),o2_=vec2(landRand(c2_),landRand(c2_+19.)),q2_=(fract(g2_)-.2-.6*o2_)*2.3;
  float tuft_=0.;
  for(int i=-1;i<=1;i++){float t2_=clamp(q2_.y/-.52,0.,1.),b2_=float(i);tuft_=max(tuft_,landLn(abs(q2_.x-b2_*(.07+.24*t2_*t2_)),.034*(1.-t2_*.8),px_)*step(q2_.y,0.)*step(-.52+.12*abs(b2_),q2_.y));}
  float stone_=landLn(abs(length(q2_*vec2(1.,1.5))-(.04+.10*fract(o2_.x*7.))),.018,px_);
  ink_=max(ink_,mix(tuft_,stone_,max(bare_,sand_))*step(.55,fract(o2_.x*9.))*(1.-smoothstep(.05,.12,px_))*.7);
}
paint_*=1.-.24*wet_;
diffuseColor.rgb=mix(paint_,inkInk,ink_*(1.-smoothstep(500.,1500.,away_)*.6));
inkBase=paint_;inkOcc=shade_;inkLine=line_;inkPen*=mix(.30,.55,rocky_);
`;

let made: T.MeshLambertMaterial | undefined;
/** The material of all open land. */
export function soil() {
  if (made) return made;
  const m = inked(new T.MeshLambertMaterial(), { true: true });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLand;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvLand=normal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <dithering_pars_fragment>", "#include <dithering_pars_fragment>\nvarying vec3 vLand;\n" + ZONES + ROCK)
      .replace("#include <color_fragment>", SOIL)
      .replace("#include <normal_fragment_begin>", "vec3 normal=normalize(mat3(viewMatrix)*N_);vec3 nonPerturbedNormal=normal;");
  };
  m.customProgramCacheKey = () => "ink-soil";
  return (made = m);
}
