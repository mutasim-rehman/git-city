import * as T from "three";
import { inked } from "../language";
import { ink3, ROCK } from "./rock";
import { BANK, FARM, LANE, PLOTS, ZONES } from "./zones";

/**
 * The ground outside the city: banded cliffs, red earth, olive slopes, terraced
 * fields, a patchwork of plots on the flat, meadows, scrub, sand and snow. Everything is worked out from the true place on
 * the ground, so hills keep their drawing at any distance.
 */
/** One colour for each crop, in the order of CROPS. */
const crops = (list: string[]) => list.slice(0, -1).map((c, i) => `k_<${i + 0.5}?${ink3(c)}:`).join("") + ink3(list[list.length - 1]!);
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

// Meadows on the flat and on easy slopes. Dry grass and flowers stand in drifts, and the ground between them stays quiet.
float mead_=(1.-smoothstep(.05,.09,steep_))*(1.-bare_)*(1.-estate_*.6);
float plot_=0.;
vec3 off3_=P_-cameraPosition;vec2 off_=off3_.xz;
if(mead_>.01){
  float h_=clump_-.45*broad_+.22*fine_,he_=.003+fwidth(h_)*.5;
  paint_=mix(paint_,${ink3("#8b8939")},.62*mead_);
  paint_=mix(paint_,${ink3("#b59b47")},smoothstep(.060-he_,.060+he_,h_)*mead_);
  paint_=mix(paint_,${ink3("#6b7533")},smoothstep(.095-he_,.095+he_,-h_)*mead_);
  // Somebody walks here every day.
  float w_=at_.x*.0034+.16*sin(at_.y*.0127)+.09*sin(at_.y*.031+at_.x*.006),d_=abs(fract(w_)-.5)/.0036,path_=smoothstep(.95+px_*.5,.95-px_*.5,d_+fine_*1.5)*mead_*step(10.,over_)*(1.-smoothstep(2.5,6.,px_));
  if(px_<1.6){
    float f_=texture2D(inkNoise,at_*.0083+.21).a-.54,fe_=smoothstep(.034,.05,f_)*mead_*(1.-path_);
    if(fe_>.01){
      // One colour to a drift, now and then a stranger in it. Heads sit on stalks that rise away from the reader.
      vec2 q_=at_/1.9+wob_*2.,c_=floor(q_),o_=vec2(landRand(c_+5.),landRand(c_+43.)),v_=(fract(q_)-.34-.32*o_)*1.9,to_=normalize(off_+1e-3);
      float k_=fract(floor(at_.x/61.+wob_.y*3.)*.38+floor(at_.y/53.+wob_.x*3.)*.27+step(.9,o_.y)*.4),lie_=clamp(away_/max(1.,cameraPosition.y-P_.y),1.,4.);
      vec3 hue_=k_<.36?${ink3("#b3292c")}:k_<.62?${ink3("#d9992c")}:k_<.82?${ink3("#efe0bd")}:${ink3("#3f4a86")};
      v_=vec2(v_.x*to_.y-v_.y*to_.x,dot(v_,to_)/lie_);
      float head_=0.,stalk_=0.,on_=step(o_.x,.30+4.*max(0.,fine_+.02))*(1.-smoothstep(.05,.13,px_));
      if(on_>.01){
        // Three heads to a plant, each with petals of its own.
        for(int i=0;i<3;i++){
          float n_=float(i)-1.,u_2=fract(o_.y*(3.7+n_)*7.),h_2=.13+.24*u_2;vec2 b_=v_-vec2(n_*.12+(fract(o_.x*(5.3+n_)*9.)-.5)*.16,h_2);
          float r_=length(b_),a_2=atan(b_.y,b_.x);
          head_=max(head_,smoothstep(px_*.5,-px_*.5,r_-(.040+.016*u_2)*(1.+.26*cos(a_2*5.+n_*2.+o_.y*6.))));
          stalk_=max(stalk_,landLn(abs(b_.x+n_*.10*(1.-clamp(v_.y/h_2,0.,1.))),.010,px_)*step(0.,v_.y)*step(v_.y,h_2));
          ink_=max(ink_,landLn(abs(r_-.018),.008,px_)*on_*fe_*.7);
        }
      }
      paint_=mix(paint_,${ink3("#4c5a2a")},stalk_*on_*fe_*(1.-head_));
      paint_=mix(paint_,hue_,max(head_*on_,.17*smoothstep(.05,.13,px_)*(1.-smoothstep(.8,1.6,px_))*step(.0,fine_+.02))*fe_);
    }
  }
  paint_=mix(paint_,mix(${ink3("#b98a5a")},${ink3("#a5764c")},step(.02,fine_)),path_);
  ink_=mix(ink_,landLn(abs(d_+fine_*1.5-.95),.05,px_)*step(-.03,fine_)*.6,path_*(1.-smoothstep(.3,1.,px_)));
}

// Terraces follow the height of the land, each step its own crop behind a dry stone wall.
float t_=P_.y/2.5+fine_*.22+wob_.x*1.2,tf_=fract(t_),tw_=max(fwidth(t_),1e-4),tk_=floor(t_);
float field_=smoothstep(${FARM.toFixed(2)},${(FARM + 0.02).toFixed(2)},farm(at_)+.5*clump_)*smoothstep(.008,.013,steep_)*(1.-smoothstep(.085,.10,steep_))*smoothstep(5.,8.,over_)*(1.-smoothstep(128.,136.,P_.y))*step(75.,length(at_-vec2(-511.,-2197.)))*(1.-smoothstep(.02,.3,estate_));
if(field_>.01){
  float plot_=floor(u_/44.+landRand(vec2(tk_,9.))*5.),k_=landRand(vec2(tk_,plot_)),seen_=1.-smoothstep(.25,.7,tw_);
  vec3 crop_=k_<.34?${ink3("#d2a443")}:k_<.62?${ink3("#8c943a")}:k_<.78?${ink3("#93624a")}:${ink3("#b3a03e")};
  float wall_=smoothstep(.17+tw_*.5,.17-tw_*.5,tf_);
  crop_=mix(crop_,${ink3("#7c5545")},wall_*seen_);
  // The lines follow the height, so on nearly flat ground they would swell. unit_ turns steps into ground.
  float unit_=tw_/px_;
  ink_=max(landLn(min(tf_,1.-tf_),min(.035,.10*unit_),tw_),landLn(abs(tf_-.17),min(.022,.07*unit_),tw_)*.7)*seen_*field_;
  // Furrows run along the step.
  float r_=fract(t_*7.),rw_=fwidth(t_*7.);
  ink_=max(ink_,landLn(abs(r_-.5),min(.05,.42*unit_),rw_)*(1.-wall_)*(1.-smoothstep(.12,.40,rw_))*.42*field_);
  paint_=mix(paint_,mix(${ink3("#ab9040")},crop_,seen_),field_);
}

// The flat land is ploughed: strips and plots with a bank round each, lanes and water channels between the blocks.
float room_=(length(vLand)-.75)*96.,blade_=0.;
if(room_>2.&&steep_<.06){
  vec4 o_;
  float e_1=plotAt(at_,o_);
  if(e_1>=0.){
    float k_=o_.x,rag_=fine_*1.5,edge_=min(e_1,(room_-4.)/clamp(fwidth(room_)*.6/px_,.04,.55))+rag_*.6;
    plot_=smoothstep(-.9-px_*.5,-.9+px_*.5,edge_);
    vec3 a_=${crops(["#dba326", "#c9973f", "#7d8c33", "#9b573a", "#7d8a38", "#5d7736", "#bd9150"])},b_=${crops(["#8a7f2b", "#a06c2d", "#566629", "#6a392b", "#465428", "#425829", "#93683c"])};
    // Rows. Leaves break their edges, and from further off the two tones run together.
    float r_=o_.z,rw_=max(fwidth(r_),1e-4),near_=1.-smoothstep(.22,.62,rw_),f_=abs(fract(r_)-.5)+fine_*(k_==3.?.22:.45),in_=smoothstep(.33+rw_*.5,.33-rw_*.5,f_);
    vec3 crop_=mix(b_,a_,mix(k_==3.?.55:.80,in_,near_));
    // Wind and weather lay a second tone over half the plot.
    float wind_=clump_+.35*broad_+.12*fine_+.05*sin(o_.w*50.),we_=.003+fwidth(wind_)*.5;
    crop_=mix(crop_,crop_*mix(vec3(.80,.84,.90),vec3(.80,.90,.70),step(k_,.5)),smoothstep(.02-we_,.02+we_,wind_)*(k_==3.?.6:1.));
    float pen_=landLn(abs(f_-.33),.030,rw_)*near_*step(-.05,fine_)*.55;
    // Every fourth furrow is a stroke of the pen that still shows from a hill.
    float r4_=o_.z*.25,w4_=rw_*.25;
    pen_=max(pen_,landLn(abs(fract(r4_)-.5),.022,w4_)*(1.-smoothstep(.10,.30,w4_))*smoothstep(-.07,-.02,fine_)*.42);
    // A standing crop has a side: dark where it ends at the bank.
    float tall_=k_==4.?1.5:k_==1.||k_==0.?.8:k_==3.||k_==6.?0.:.45,half_=${BANK.toFixed(2)},p2_=px_*.5;
    crop_=mix(crop_,b_*.55,smoothstep(half_+tall_+p2_,half_+tall_-p2_,edge_)*step(.1,tall_)*(1.-smoothstep(1.5,3.5,px_)));
    // The bank: grass on both sides and a trodden line on top.
    float lane_=min(o_.y,99.),bank_=smoothstep(half_+p2_,half_-p2_,edge_),way_=smoothstep(.50+p2_,.50-p2_,edge_+rag_*.2)*step(.35,fract(o_.w*7.))*(1.-smoothstep(.8,2.,px_));
    vec3 side_=mix(${ink3("#6a7430")},${ink3("#8a8a38")},step(.015,fine_+clump_*.3));
    side_=mix(side_,${ink3("#b98a5a")},way_);
    crop_=mix(crop_,side_,bank_);
    pen_=mix(pen_,0.,bank_);
    pen_=max(pen_,landLn(abs(edge_-half_),.055,px_)*(1.-smoothstep(1.2,3.6,px_))*.85);
    // Round every block runs a cart track. Beside some of them water is led to the fields.
    if(lane_<9.&&room_>5.){
      float wet_2=step(.52,landRand(floor(at_/420.+wob_*.4)+61.)),l_=lane_+rag_*.35,in_2=smoothstep(${LANE.toFixed(1)}+p2_,${LANE.toFixed(1)}-p2_,l_);
      vec3 track_=mix(${ink3("#bd8d5d")},${ink3("#a87a50")},step(.0,fine_+clump_*.4));
      track_=mix(track_,${ink3("#7d8036")},smoothstep(.42+p2_,.42-p2_,l_)*(1.-smoothstep(.6,1.6,px_)));
      float lines_=landLn(abs(l_-${LANE.toFixed(1)}),.055,px_);
      if(wet_2>.5){
        // Still water between two banks of earth. It shows the sky, and a thin shadow under the near bank.
        track_=mix(${ink3("#8d6a45")},${ink3("#6f7634")},smoothstep(1.9-p2_,1.9+p2_,l_));
        float w_2=smoothstep(1.25+p2_,1.25-p2_,l_);
        track_=mix(track_,mix(${ink3("#5d9a9c")},${ink3("#b9d3c4")},smoothstep(-.01,.01,fine_+.25*clump_-.02)),w_2);
        lines_=max(lines_*.7,landLn(abs(l_-1.25),.07,px_));
      }
      crop_=mix(crop_,track_,in_2);
      pen_=mix(pen_,0.,in_2);
      pen_=max(pen_,lines_*(1.-smoothstep(1.4,4.,px_))*.8);
    }
    blade_=plot_*step(half_+tall_+.2,edge_)*(k_==3.?0.:k_==6.?.5:1.);
    paint_=mix(paint_,crop_,plot_);
    ink_=mix(ink_,pen_,plot_);
    field_=max(field_,plot_);
  }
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
  rock_=hillStone(rock_,at_);
  rock_=mix(rock_,mix(${ink3("#837f36")},mix(${ink3("#75803a")},paint_,.75),estate_),ledge_);mark_*=1.-ledge_*mix(.7,.95,estate_);hollow_*=1.-ledge_;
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
  float want_=clamp(.30+.17*wood(at_)+.5*cedars(at_)-.25*field_-.55*plot_-.30*rocky_-.5*high_-estate_,0.,.92);
  for(int i=0;i<2;i++){
    float size_=i==0?9.5:27.,show_=(i==0?dab_:smoothstep(380.,760.,away_))*(1.-smoothstep(.14,.42,px_/size_));
    if(show_<.02)continue;
    vec2 q_=at_/size_+wob_*2.,c_=floor(q_);
    float id_=landRand(c_+float(i)*31.);
    if(id_>want_)continue;
    // Seen from the side it is pulled up along the line of sight, so it always looks round.
    vec2 o_=vec2(landRand(c_+3.),landRand(c_+11.)),d_=(fract(q_)-.36-.28*o_)*size_,to_=normalize(off_+1e-3);
    float lie_=clamp(1./max(dot(N_,-normalize(off3_)),.2),1.,1.6),pw_=px_*.8;
    vec2 v_=vec2(d_.x*to_.y-d_.y*to_.x,dot(d_,to_)/lie_),s_2=normalize(vec2(sun_.x*to_.y-sun_.y*to_.x,.75+.4*dot(sun_,to_)));
    // It shrinks away with distance. Fading it out would leave a pale bubble on the grass.
    float r_=size_*(.17+.09*fract(id_*37.))/sqrt(lie_)*show_,foot_=v_.y+r_*.62,turn_=atan(v_.x,max(foot_,1e-3)),
      leaves_=turn_*(2.2+1.5*fract(id_*53.))+id_*9.,cut_=abs(sin(leaves_)),l_=length(vec2(v_.x,foot_)),
      rim_=r_*(1.66-.62*cut_-.42*abs(turn_)/1.571+.9*fine_),in_=smoothstep(rim_+pw_,rim_-pw_,l_)*smoothstep(-pw_,pw_,foot_);
    // A fan of leaves on a flat foot, one side of every leaf in shade, and its shadow on the ground away from the sun.
    float cast_=smoothstep(1.+pw_/r_,1.-pw_/r_,length(vec2(v_.x+s_2.x*r_*.95,foot_-r_*.08)/vec2(1.35,.42)/r_))*(1.-in_);
    paint_*=1.-cast_*vec3(.42,.36,.26);
    float day_=cos(leaves_)*sin(leaves_)*sign(s_2.x+.001);
    vec3 leaf_=mix(${ink3("#3a5130")},${ink3("#58733a")},smoothstep(-.06,.06,day_+.55*(l_/r_-.75)));
    leaf_=mix(leaf_,${ink3("#81944a")},smoothstep(.10,.18,day_-.25)*step(r_*.62,l_));
    paint_=mix(paint_,leaf_,in_);ink_*=1.-in_;shade_*=1.-in_;
    ink_=max(ink_,landLn(abs(l_-rim_),.09,px_)*step(0.,foot_)*(1.-smoothstep(.25,.9,px_))*.55);
  }
}

// Snow lies where the slope can hold it.
float s_=(P_.y-415.)/240.+broad_*1.1+clump_*.7-steep_*.62+.15,snow_=smoothstep(-.02,.02,s_);
paint_=mix(paint_,${ink3("#f6ecdd")},snow_);ink_*=1.-snow_*.75;shade_*=1.-snow_;

// Sand at the waterline, dark where the waves reach.
float beach_=over_-4.2-clump_*10.-fine_*1.4,be_=.04+fwidth(beach_)*.6,sand_=smoothstep(be_,-be_,beach_)*(1.-smoothstep(.20,.24,steep_))*(1.-plot_);
paint_=mix(paint_,${ink3("#dfb88b")},sand_);ink_*=1.-sand_;
paint_=mix(paint_,paint_*vec3(.60,.62,.70),smoothstep(.15,-.15,over_-.9-fine_*2.));

// Grass drawn with the pen, and pebbles. Every tuft is three strokes that rise away from the reader, so they stand up on the page.
if(px_<.5&&rocky_<.5&&(plot_<.5||blade_>.1)){
  float lush_2=clump_-.45*broad_+.22*fine_,rim_=1.-smoothstep(.0,.022,abs(lush_2-.060));
  for(int i=0;i<2;i++){
    if(i>0&&blade_>.1)break;
    float size_=blade_>.1?1.35:i==0?2.1:6.3,wide_=i==0?.030:.055,show_=1.-smoothstep(wide_*1.8,wide_*4.5,px_);
    if(show_<.02)continue;
    vec2 g2_=at_/size_+float(i)*9.3,c2_=floor(g2_),o2_=vec2(landRand(c2_),landRand(c2_+19.)),q2_=(fract(g2_)-.28-.44*o2_)*size_;
    // Tufts crowd in the drifts. Between them the paper stays clean.
    if(fract(o2_.x*9.)>.22+3.2*max(0.,lush_2)+.55*rim_+.18*float(i)+.55*blade_)continue;
    vec2 to_=normalize(off_-q2_+1e-3);
    float long_=size_*(.16+.10*o2_.y),tuft_=0.;
    q2_=vec2(q2_.x*to_.y-q2_.y*to_.x,dot(q2_,to_))+vec2(0.,long_*.5);
    for(int j=-1;j<=1;j++){float b2_=float(j),l2_=long_*(1.-.22*abs(b2_)-.16*b2_*(o2_.x-.5)),t2_=clamp(q2_.y/l2_,0.,1.);tuft_=max(tuft_,landLn(abs(q2_.x-(b2_*(.016+.05*o2_.x)+(o2_.y-.5)*.09*t2_)*size_*(.35+t2_)),wide_*(1.-t2_*.75),px_)*step(0.,q2_.y)*step(q2_.y,l2_));}
    float stone_=i>0?0.:landLn(abs(length(q2_-vec2(0.,.2))-(.05+.10*fract(o2_.x*7.))),.018,px_);
    ink_=max(ink_,mix(tuft_,stone_,max(bare_,sand_))*show_*(.72-.27*blade_)*(1.-cedar_));
  }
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
      .replace("#include <dithering_pars_fragment>", "#include <dithering_pars_fragment>\nvarying vec3 vLand;\n" + ZONES + ROCK + PLOTS)
      .replace("#include <color_fragment>", SOIL)
      .replace("#include <normal_fragment_begin>", "vec3 normal=normalize(mat3(viewMatrix)*N_);vec3 nonPerturbedNormal=normal;");
  };
  m.customProgramCacheKey = () => "ink-soil";
  return (made = m);
}
