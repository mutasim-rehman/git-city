import * as T from "three";
import { inked } from "../language";
import { ROCK } from "../land/rock";
import { ZONES } from "../land/zones";
import { INDOORS } from "./indoors";
import type { Printed } from "./press";

/**
 * One material for everything built by the press. Each kind of surface has its
 * own mark: broken courses for brick, slats for shutters, stars for lattice.
 * Marks keep an even spacing on the page. As a wall moves away, every second
 * line drops out, so it never turns to grey noise.
 */
const PARS = /* glsl */ `
flat varying vec3 inkMat;    // material, phase, line strength
varying vec4 inkTone;        // paint, hollow
varying vec4 inkAux;         // pattern position, lamp light, height above the street
varying vec3 inkFace;
vec3 inkTilt=vec3(0.);       // turns the face of a rock a little
float inkRand(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float inkLn(float d,float w,float px){return 1.-smoothstep(w-px*.5,w+px*.5,d);}
// Ink in x, change of tone in y.
vec2 inkBricks(vec2 w,vec2 size,float px,float patchy){
  float row=floor(w.y/size.y),x=w.x/size.x+.5*mod(row,2.),col=floor(x);
  vec2 f=vec2(fract(x)*size.x,fract(w.y/size.y)*size.y);
  float a=inkRand(vec2(col,row)),b=inkRand(vec2(col+71.,row+13.)),wide=max(size.y*.05,px*.42);
  float bed=inkLn(f.y,wide,px)*step(a,patchy),joint=inkLn(f.x,wide,px)*step(b,patchy*.92);
  return vec2(max(bed,joint),a-.5);
}
// Height of an arch above its springing line, x from its middle.
float inkHead(float x,float h,float rise,float kind){
  if(rise<.1)return 0.;
  float c=(rise*rise-h*h)/(2.*h),R=h+c,a=min(abs(x),h)+c,y=sqrt(max(0.,R*R-a*a)),t=abs(x)/h;
  if(kind<.5)y+=rise*(.10*pow(max(0.,1.-t/.26),2.)-.05*sin(3.1416*min(1.,t*1.3)));
  else if(kind<1.5)y-=rise*.075*abs(sin(t*9.42+.35));
  return y;
}
// Inside a tall recess this is the distance to its edge. p runs from the middle of the bay and up from its foot.
float inkRecess(vec2 p,float h,float spring,float rise,float kind){
  return min(min(h-abs(p.x),spring+inkHead(p.x,h,rise,kind)-p.y),p.y-.5);
}
float inkPanes(vec2 g,float kind,float px,float grow,out float sill){
  // A window in a unit cell. Returns its cover; the head follows the style.
  vec2 p=g-vec2(.5,.0);
  float w=(kind<1.5?.27:kind<2.5?.33:kind<3.5?.42:.20)+grow,x=abs(p.x);
  float top=(kind<.5?.60+.24*sqrt(max(0.,1.-pow(x/w,1.6))):kind<1.5?.66+.17*sqrt(max(0.,1.-x*x/(w*w))):.80)+grow*1.1;
  sill=step(x,w+.07)*step(.15,p.y)*step(p.y,.20);
  return smoothstep(w+px,w-px,x)*smoothstep(.20-px,.20+px,p.y+grow*.5)*smoothstep(top+px,top-px,p.y);
}
`;

const PAINT = /* glsl */ `
float mat_=floor(inkMat.x+.5),phase_=inkMat.y,panes_=0.;
if(mat_==11.){panes_=1.;mat_=1.;}else if(mat_==19.){panes_=1.;mat_=3.;}else if(mat_==20.){panes_=1.;mat_=2.;}
bool stack_=mat_>27.5&&mat_<30.5;
vec2 grid_=inkAux.xy;
vec3 paint_=inkTone.rgb;
float hollow_=inkTone.a,warm_=inkAux.z,night_=inkAir.x,on_=inkOn,inkSet=0.;
vec3 F_=normalize(inkFace);
vec2 along_=normalize(vec2(F_.z,-F_.x)+vec2(1e-4,0.));
vec2 w_=abs(F_.y)>.75?inkSite.xz:vec2(dot(inkSite.xz,along_),inkSite.y);
vec2 foot_=fwidth(w_);
float px_=max(foot_.y,foot_.x*.6)+1e-4,dist_=length(vViewPosition),gridPx_=fwidth(inkAux.x),edge_=0.;
vec3 inkSeen_=paint_;
if(stack_){
  // A tower wall drawn on one flat sheet. The line of sight is followed into each
  // recess, and so is the sunlight, so the arches have real depth without any shape behind them.
  float kind=mod(phase_,4.),bays=mod(floor(phase_/4.),8.)+1.,seed=floor(phase_/32.);
  float pitch=inkMat.z*.05,tall=floor(hollow_*255.+.5)*4.5,h=pitch*(kind==2.?.31:.34),bay=floor(inkAux.x);
  mat_=mat_<28.5?1.:mat_<29.5?3.:2.;hollow_=0.;
  vec2 p=vec2((fract(inkAux.x)-.5)*pitch,tall-inkAux.y*4.5);
  float rise=kind==2.?0.:min(tall*.42,h*(kind==1.?1.24:1.72)),spring=tall-1.5-rise,in_=inkRecess(p,h,spring,rise,kind);
  vec3 pale=mix(paint_*1.16,vec3(.80,.60,.36),.5);
  mat3 turn_=transpose(mat3(viewMatrix));
  vec3 V_=turn_*normalize(vViewPosition),L_=vec3(0.,1.,0.);
  #if NUM_DIR_LIGHTS > 0
    L_=turn_*directionalLights[0].direction;
  #endif
  vec2 eye=-1.15/max(dot(V_,F_),.12)*vec2(dot(V_.xz,along_),V_.y),sun=1.15/max(dot(L_,F_),.05)*vec2(dot(L_.xz,along_),L_.y);
  if(in_>0.){
    vec2 b=p+eye;
    if(inkRecess(b,h,spring,rise,kind)>0.){
      // The back wall, with a grid of windows.
      float m=max(1.,floor(h*2./2.3+.5));
      w_+=eye;grid_=vec2((b.x/(2.*h)+.5+bay)*m,b.y/4.5);gridPx_=foot_.x*m/(2.*h);
      panes_=1.;inkOpen=step(0.,inkRecess(b+sun,h,spring,rise,kind));
      phase_=(kind>1.5?3.:kind)+8.*mod(seed*5.+bay*3.,29.);
      if(kind==3.){paint_=vec3(.034,.205,.272);mat_=2.;}
      hollow_=.10*(1.-inkOpen);inkSeen_=paint_*.55;
    }else{
      // The cheeks of the recess: one side takes the sun, the other and the soffit do not.
      bool cheek=abs(b.x)>h;
      inkOpen=cheek?step(b.x*sun.x,0.):b.y<.5?1.:0.;
      hollow_=cheek?.06:.24;inkSeen_=paint_*.55;
      if(kind==3.)mat_=1.;
    }
    edge_=1.-smoothstep(px_*.6,px_*1.6,in_);
  }else{
    float down=tall-p.y,side=pitch*.5-abs(p.x),next=p.x>0.?bay+1.:bay,floor_=p.y/4.5;
    inkOpen=step(.22+.65*sun.y,down);
    if(-in_<.5&&p.y>spring&&kind!=2.){paint_=pale;mat_=0.;inkSeen_=pale;edge_=1.-smoothstep(px_*.5,px_*1.4,.5+in_);}
    else if(down<.95&&down>.2){mat_=5.;phase_=60.;paint_=mix(paint_*.86,pale,.35);}
    else if(side<.32&&next>.5&&next<bays-.5&&mod(floor(floor_),2.)>.5&&floor_<tall/4.5-1.&&fract(floor_)<.58){
      mat_=6.;grid_=vec2(p.x>0.?.5-side/.64:.5+side/.64,fract(floor_)*5.2);phase_=mod(seed*31.+floor(floor_)*37.+next*53.,255.);
    }
  }
}
vec4 grit_=texture2D(inkNoise,w_*.047),fine_=texture2D(inkNoise,w_*.21);
inkLine=inkMat.z;
if(stack_)inkLine=2.;else inkSeen_=paint_;
diffuseColor.rgb=paint_;inkBase=inkSeen_;
vec3 ink_=inkInk;
float mark_=0.,near_=1.-smoothstep(90.,330.,dist_);
if(mat_==1.||mat_==13.){
  // Brick. The illustrator draws some courses and lets the eye fill in the rest.
  bool ring=mat_==13.;
  if(ring){
    float k=inkAux.x,f=min(fract(k),1.-fract(k)),fw=fwidth(k);
    bool rib=phase_>.5;
    mark_=inkLn(f,rib?.008+fw*.35:.045,fw)*(1.-smoothstep(.18,.5,fw))*(rib?.8:1.);
    paint_*=mod(floor(k),2.)<1.?rib?.93:.90:rib?1.05:1.10;
  }else{
    float o=max(0.,log2(px_*7.5/.205)),lo=floor(o),t=o-lo;
    vec2 q=w_+(fine_.a-.5)*.05;
    float want=mix(.20,.86,smoothstep(.46,.60,grit_.a));
    vec2 A=inkBricks(q,vec2(.60,.205)*exp2(lo),px_,want),B=inkBricks(q,vec2(.60,.205)*exp2(lo+1.),px_,want);
    mark_=mix(A.x,B.x,t)*(1.-smoothstep(2.,4.2,o))*.62;
    float each=mix(A.y,B.y,t);
    paint_*=1.+(step(.34,each)*.13-step(each,-.36)*.20)*(1.-smoothstep(1.2,3.,o));
    paint_*=1.-.09*smoothstep(.55,.57,grit_.a);
  }
}
if(mat_==2.){
  vec2 A=inkBricks(w_+(fine_.a-.5)*.04,vec2(1.55,.76),px_,.72);
  mark_=A.x*(1.-smoothstep(.05,.22,px_))*.62;
  paint_*=1.+.09*A.y*(1.-smoothstep(.08,.3,px_));
}
if(mat_==3.){
  // Lime plaster: rain runs, a few cracks, and brick where it has fallen away.
  float run=texture2D(inkNoise,vec2(w_.x*.23,w_.y*.017)).a;
  paint_*=1.-.13*smoothstep(.56,.575,run)*smoothstep(.40,.60,grit_.a);
  float bare=grit_.a*.75+fine_.a*.25,edge=fwidth(bare)+.004;
  float whole=max(panes_,step(phase_,99.));
  float gone=smoothstep(.655-edge,.655+edge,bare)*whole;
  if(gone>.01){
    vec2 A=inkBricks(w_,vec2(.60,.205),px_,.9);
    vec3 under=pow(vec3(.69,.34,.24),vec3(2.2))*(1.+.4*A.y);
    paint_=mix(paint_,mix(under,ink_,A.x*.7*(1.-smoothstep(.03,.12,px_))),gone);
  }
  mark_=max(mark_,(1.-smoothstep(1.,2.4,abs(bare-.655)/edge*2.))*.75*whole*near_);
  float crack=abs(texture2D(inkNoise,w_*.031+.37).a-.5);
  mark_=max(mark_,inkLn(crack,.0012,fwidth(crack))*step(.58,grit_.a)*.55*near_);
}
if(mat_==4.){
  float k=w_.y/.21,f=fract(k),fw=fwidth(k),seen=1.-smoothstep(.22,.6,fw);
  float slat=smoothstep(.60-fw,.60+fw,f);
  paint_=mix(paint_*.70,paint_*mix(1.06,.42,slat),seen);
}
if(mat_==5.&&phase_<20.){
  // Fishing net: knotted twine with the dark of the heap behind it.
  vec2 q=vec2(w_.x+w_.y,w_.x-w_.y)/.42+(texture2D(inkNoise,w_*.09).r-.5)*.9,g=abs(fract(q)-.5);
  float fw=max(fwidth(q.x),fwidth(q.y)),line=max(smoothstep(.36-fw,.36+fw,g.x),smoothstep(.36-fw,.36+fw,g.y)),seen=1.-smoothstep(.22,.6,fw);
  paint_=mix(paint_*.80,mix(paint_*.46,paint_*1.16,line),seen);
}
else if(mat_==5.){
  // Pierced screen: eight-point stars cut through the stone.
  vec2 q=w_/.58,g=abs(fract(q)-.5),h=abs(fract(q+.5)-.5);
  float fw=max(fwidth(q.x),fwidth(q.y)),star=min(max(g.x,g.y),(g.x+g.y)*.70),gap=min(max(h.x,h.y),(h.x+h.y)*.70);
  float cut=max(1.-smoothstep(.30-fw*.6,.30+fw*.6,star),1.-smoothstep(.115-fw*.6,.115+fw*.6,gap));
  float seen=1.-smoothstep(.20,.55,fw);
  vec3 dark=mix(ink_*1.3+paint_*.06,vec3(1.,.55,.14)*.8,on_*step(phase_,79.)*.75);
  paint_=mix(mix(paint_,dark,.52),mix(paint_,dark,cut),seen);
}
if(mat_==6.||panes_>.5){
  // Glass by day holds a dark room and a slash of sky. After dark some of it glows.
  float id=phase_/255.,cover=1.,fw=1.,ledge=0.;
  vec2 pane=grid_;
  float style=0.;
  if(panes_>.5){
    vec2 cell=floor(grid_);
    style=mod(phase_,8.);
    float ex=gridPx_*.5;
    vec2 g0=fract(grid_);float blur=clamp(ex,.004,.4),away=1.-smoothstep(.30,1.1,ex);
    cover=inkPanes(g0,style,blur,0.,ledge)*away;
    // A pale surround and a pierced band between floors, as on the houses close by.
    float ledge2,rim=inkPanes(g0,style,blur,.055,ledge2)*away;
    vec3 pale=mix(paint_*1.16,vec3(.80,.60,.36),.5);
    float belt=smoothstep(.015,.03,g0.y)*smoothstep(.135,.12,g0.y);
    vec2 di=abs(fract(vec2(g0.x*4.,g0.y*13.))-.5);
    paint_=mix(paint_,paint_*mix(.80,.42,smoothstep(.34,.26,di.x+di.y)*(1.-smoothstep(.10,.35,ex*4.))),belt*away);
    paint_=mix(paint_,pale,rim*.85);mark_*=1.-rim;
    pane=(g0-vec2(.5,.2))*vec2(3.6,5.);
    id=inkRand(cell+floor(phase_)*3.1);
  }
  float lit=step(1.-mix(.62,.44,panes_)*on_,fract(id*7.31))*step(.02,on_);
  vec3 deep=mix(ink_*1.1,inkShade*vec3(.16,.20,.22),.55);
  float slash=fract((pane.x*.55+pane.y*.42)*.33+id*3.);
  vec3 g=mix(deep,mix(inkLow,inkMid,.5)*.40,smoothstep(.74,.76,slash)*smoothstep(.90,.88,slash)*(1.-night_)*step(.45,fract(id*3.7)));
  // Some rooms have a curtain drawn half across.
  float blind=step(fract(id*13.7),.34)*step(fract(id*5.1),.5+.5*sin(pane.y*.9+id*40.)*0.+.5*step(pane.y,1.+2.2*fract(id*3.3)));
  vec3 cloth=mix(vec3(.62,.32,.16),vec3(.70,.62,.46),step(.5,fract(id*23.)))*(.75+.25*step(.4,fract(pane.x*2.3)));
  g=mix(g,cloth*(inkShade+.12),blind*.8*(1.-lit));
  vec3 glow=mix(vec3(1.02,.60,.17),vec3(1.05,.80,.36),fract(id*17.))*mix(1.,.72,blind);
  glow*=.86+.14*step(.5,fract(pane.x*.5+id));
  g=mix(g,glow,lit);
  vec2 bar=min(fract(pane),1.-fract(pane));vec2 bw=fwidth(pane);
  float frame=max(inkLn(bar.x,.035,bw.x),inkLn(bar.y,.035,bw.y))*(1.-smoothstep(.12,.45,max(bw.x,bw.y)));
  g=mix(g,panes_>.5?ink_:mix(ink_,paint_,.55),frame*.9);
  if(panes_>.5){
    paint_=mix(paint_*(1.+.16*ledge*near_),g,cover);
    inkSet=cover;mark_*=1.-cover;
    // A dark line under the head and down one side gives the opening depth.
    paint_=mix(paint_,ink_,cover*smoothstep(.62,.80,fract(grid_.y))*.55*(1.-lit));
  }else{paint_=g;inkSet=1.;}
}
if(mat_==7.){
  // The inside of a shop: shelves in the dark by day, a lit stage at night.
  float k=fract(w_.y/.92),shelf=inkLn(min(k,1.-k),.035,fwidth(w_.y)/.92);
  float item=inkRand(vec2(floor(w_.x/.34),floor(w_.y/.92)+phase_)),tall=.25+.6*fract(item*7.);
  float box=step(k,tall)*step(.10,fract(w_.x/.34))*step(.25,item)*(1.-smoothstep(.10,.30,px_));
  vec3 thing=mix(vec3(.55,.10,.08),mix(vec3(.72,.42,.08),vec3(.06,.26,.27),step(.66,fract(item*31.))),step(.33,fract(item*31.)));
  paint_=mix(paint_,thing,box*.85);
  mark_=max(mark_,shelf*.8*(1.-smoothstep(.12,.4,px_)));
  // Some are shut for the night, with a ribbed door pulled down.
  float shut_=step(63.5,phase_)*night_,rib=fract(w_.y/.24),rw=fwidth(w_.y)/.24;
  paint_=mix(paint_,vec3(.055,.105,.115)*mix(1.,.55+.75*smoothstep(.45-rw,.45+rw,rib),1.-smoothstep(.3,.7,rw)),shut_);mark_*=1.-shut_;
  float day_=(1.-on_)*step(phase_,63.5);
  paint_=mix(paint_,paint_*vec3(1.30,.86,.44)+vec3(.13,.055,.008),day_*.85);
  inkSet=day_*.62;hollow_*=(1.-on_)*mix(1.,.34,day_);warm_=max(warm_,max(0.,on_-shut_)*mix(1.55,1.05,night_));
}
if(mat_==8.){
  float s=fract(inkAux.x),e=fwidth(inkAux.x);
  if(mod(phase_,2.)>.5)paint_=mix(paint_,vec3(.84,.72,.52),smoothstep(.5-e,.5+e,s)*smoothstep(1.+e,1.-e,s));
  float fold=texture2D(inkNoise,vec2(inkAux.x*.37,inkAux.y*.03)).a;
  paint_*=1.-.16*smoothstep(.55,.57,fold);
}
if(mat_==9.){
  vec2 A=inkBricks(w_,vec2(1.3,1.3),px_,.42);
  mark_=A.x*(1.-smoothstep(.10,.4,px_))*.5;
  paint_*=1.-.16*smoothstep(.56,.575,grit_.a)+.08*A.y*(1.-smoothstep(.2,.6,px_));
}
if(mat_==10.){
  float k=w_.x/.30,f=fract(k),fw=fwidth(k),seen=1.-smoothstep(.25,.7,fw);
  paint_*=mix(.86,mix(1.08,.62,smoothstep(.5-fw,.5+fw,f)),seen);
  paint_=mix(paint_,vec3(.40,.15,.06),smoothstep(.60,.62,grit_.a)*.7);
}
if(mat_==12.){
  float k=w_.x/.36,f=min(fract(k),1.-fract(k)),fw=fwidth(k);
  mark_=inkLn(f,.05,fw)*(1.-smoothstep(.25,.7,fw))*.8;
}
if(mat_==14.){
  // Fruit, spice and brass: packed rounds, each with a rim and a light spot.
  vec2 q=w_/.27;q.x+=.5*mod(floor(q.y),2.);
  vec2 c=fract(q)-.5;float r=length(c),fw=fwidth(q.x),id=inkRand(floor(q)+phase_),seen=1.-smoothstep(.18,.5,fw);
  paint_*=.80+.42*id;
  paint_=mix(paint_,paint_*1.55+.05,smoothstep(.15+fw,.15-fw,length(c-vec2(-.12,.14)))*seen);
  mark_=smoothstep(.40-fw,.40+fw,r)*seen;
}
if(mat_==16.){
  vec2 A=inkBricks(w_+(fine_.a-.5)*.05,vec2(1.55,.92),px_,.80);
  mark_=A.x*(1.-smoothstep(.10,.34,px_))*.55;
  paint_*=1.+.16*A.y*(1.-smoothstep(.15,.5,px_));
}
if(mat_==15.){
  // Clipped leaves: three flat tones in clumps, with a few flicks of the pen between them.
  float lump=texture2D(inkNoise,w_*.17).a*.55+fine_.a*.30+texture2D(inkNoise,w_*.53).a*.15,e=.006+fwidth(lump)*.5;
  paint_*=mix(.62,1.,smoothstep(.485-e,.485+e,lump));
  paint_=mix(paint_,paint_*vec3(1.55,1.28,.66),smoothstep(.545-e,.545+e,lump));
  vec2 q=w_/.34,c=floor(q),o=vec2(inkRand(c),inkRand(c+7.)),r=(fract(q)-.25-.5*o)*.34;
  float turn=o.x*6.28;r=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*r;
  mark_=inkLn(abs(r.x-r.y*r.y*4.),.012,px_)*step(abs(r.y),.075)*step(.45,o.y)*(1.-smoothstep(.02,.07,px_))*.8;
}
if(mat_==18.){
  hollow_=0.;
  if(phase_>7.5){
    // Glass that keeps its own colour. A bulb is pale in the middle and deepens towards the rim.
    warm_=0.;inkSet=1.;
    if(phase_>8.5){
      float f_=abs(dot(normalize(inkFace),normalize(vViewPosition*mat3(viewMatrix)))),e_=fwidth(f_)+.02;
      paint_=mix(paint_*vec3(.98,.70,.40),mix(paint_,vec3(1.,.83,.44),.74),smoothstep(.66-e_,.66+e_,f_));
    }
  }else warm_=on_*mix(3.4,2.4,night_);
}
if(mat_>20.5){
  float wet_=inkWet(inkSite);
  if(mat_==21.){
    // Asphalt: long dry strokes that run with the traffic, darker where the wheels go.
    inkLine=0.;
    vec2 r=inkAux.xy;float half_=phase_/8.,gut=half_-abs(r.x);bool open=phase_>250.;
    float wash=texture2D(inkNoise,vec2(r.x*.043,r.y*.015625)).a,broad=texture2D(inkNoise,inkSite.xz*.011).a;
    paint_*=1.-.075*smoothstep(.505,.515,wash)*near_-.06*smoothstep(.55,.56,broad);
    if(!open){
      float lane=abs(abs(r.x)-half_*.5);
      paint_*=1.-.07*smoothstep(.62,.30,abs(lane-.95)+(fine_.a-.5)*.7);
      // Dust and leaves gather by the kerb.
      paint_=mix(paint_,paint_*vec3(1.15,1.,.80),smoothstep(1.7,.2,gut+(grit_.a-.5)*3.));
      // Patched trenches, each with its own edge.
      vec2 g=vec2(r.x+half_,r.y)/vec2(half_,32.),c=floor(g),f=(fract(g)-.5)*vec2(half_,32.);
      float id=inkRand(c+vec2(floor(half_),7.));
      vec2 size=vec2(1.1+2.*fract(id*7.),1.6+3.6*fract(id*13.));
      float d=max(abs(f.x-(fract(id*31.)-.5)*3.)-size.x,abs(f.y-(fract(id*17.)-.5)*18.)-size.y)+(fine_.a-.5)*.16;
      if(id>.52){paint_*=1.-.11*step(d,0.);mark_=inkLn(abs(d),.035,px_)*.7*(1.-smoothstep(.06,.25,px_));}
      // Iron covers.
      vec2 m=vec2(r.x-half_*.42,mod(r.y+9.,64.)-31.);float rr=length(m);
      if(rr<.95&&inkMat.z<.5){float ring=max(inkLn(abs(rr-.86),.035,px_),inkLn(abs(rr-.66),.02,px_)),grid=step(.55,fract(m.x*4.))*step(.55,fract(m.y*4.));
        paint_=mix(paint_*.55,paint_*.80,grid*step(rr,.62)*(1.-smoothstep(.05,.14,px_)));mark_=max(mark_,ring);}
    }
    float want=.05+.42*smoothstep(.50,.62,wash);
    mark_=max(mark_,inkHatch(r,dFdx(r),dFdy(r),vec2(1.,0.),want)*.27);
    inkMirror=step(.02,wet_);
    paint_*=1.-.42*wet_;
  }else if(mat_==22.){
    // Road paint: brushed on by hand and worn thin.
    float worn=fine_.a*.55+grit_.a*.45;
    paint_=mix(paint_,vec3(.235,.205,.215),smoothstep(.555,.57,worn)*.72*near_);
    inkMirror=step(.02,wet_);paint_*=1.-.30*wet_;
  }else if(mat_==23.){
    float k=inkAux.x/1.5,f=min(fract(k),1.-fract(k)),fw=fwidth(k),odd=mod(floor(k),2.),far_=smoothstep(.25,.9,fw);
    vec3 coal=vec3(.022,.021,.026);
    if(phase_>.5)paint_=mix(mix(paint_,coal,odd),mix(paint_,coal,.5),far_);
    else paint_*=1.+.08*(odd-.5)*(1.-far_);
    paint_*=1.-.12*smoothstep(.56,.575,grit_.a);
    mark_=inkLn(f,.03,fw)*(1.-smoothstep(.12,.4,fw))*.8;
    paint_*=1.-.22*wet_;
  }else if(mat_==24.){
    // Grass: one flat green, mown in bands where someone keeps it, with tufts flicked in by pen.
    float broad=grit_.a*.35+texture2D(inkNoise,w_*vec2(.0117,.0193)).a*.65,be=.004+fwidth(broad)*.5;
    paint_=mix(paint_,paint_*vec3(1.13,1.07,.84),smoothstep(.505-be,.505+be,broad));
    paint_=mix(paint_,paint_*vec3(.80,.86,.88),smoothstep(.57-be,.57+be,broad));
    if(phase_>.5){float m=(phase_>1.5?w_.y:w_.x)/5.5,mw=fwidth(m);
      paint_*=1.+.075*(smoothstep(.25-mw,.25+mw,abs(fract(m)-.5))*2.-1.)*(1.-smoothstep(.3,.9,mw));}
    vec2 g=w_/2.1,c=floor(g),o=vec2(inkRand(c),inkRand(c+19.)),q=(fract(g)-.2-.6*o)*2.1;
    float tuft=0.;
    for(int i=-1;i<=1;i++){float t=clamp(q.y/-.52,0.,1.),b=float(i);tuft=max(tuft,inkLn(abs(q.x-b*(.07+.24*t*t)),.034*(1.-t*.8),px_)*step(q.y,0.)*step(-.52+.12*abs(b),q.y));}
    mark_=tuft*step(.42,fract(o.x*9.))*(1.-smoothstep(.05,.17,px_))*.75;
    paint_*=1.-.22*wet_;
  }else if(mat_==25.){
    // Brick on edge, laid three this way and three that way.
    vec2 b=w_/1.26+(fine_.a-.5)*.03,c=floor(b),f=fract(b);if(mod(c.x+c.y,2.)>.5)f=f.yx;
    float row=fract(f.y*3.),id=inkRand(c*3.+floor(f.y*3.)),pw=px_/1.26;
    float edge=min(min(f.x,1.-f.x),min(row,1.-row)/3.),seen=1.-smoothstep(.10,.34,px_);
    mark_=inkLn(edge,.02,pw)*step(.24,id)*.52*seen;
    paint_*=1.+(id-.5)*.20*seen;
    paint_=mix(paint_,paint_*vec3(.74,.78,.62),smoothstep(.555,.57,grit_.a)*.75);
    inkMirror=step(.02,wet_);paint_*=1.-.32*wet_;
  }else if(mat_==26.){
    // Bare earth: broad washes and a scatter of stones.
    float broad=grit_.a*.6+fine_.a*.15+texture2D(inkNoise,w_*.013).a*.25;
    paint_*=1.+.12*smoothstep(.50,.51,broad)-.14*smoothstep(.55,.56,broad);
    vec2 g=w_/1.15,c=floor(g),o=vec2(inkRand(c+3.),inkRand(c+29.)),q=(fract(g)-.2-.6*o)*1.15;
    float r=length(q*vec2(1.,1.5)),big=.03+.09*fract(o.x*7.);
    mark_=inkLn(abs(r-big),.016,px_)*step(.62,fract(o.y*11.))*(1.-smoothstep(.04,.13,px_))*.8;
    paint_*=1.-.24*wet_;
  }
  else if(mat_==31.){
    // Still water: one dark tone that pales towards the sky, combed by long slow strokes.
    vec3 V_=transpose(mat3(viewMatrix))*normalize(vViewPosition);
    float t=inkAir.z,low=1.-clamp(V_.y,0.,1.);vec2 q=inkSite.xz;
    float a=texture2D(inkNoise,q*vec2(.0117,.061)+vec2(t*.0021,t*.0036)).a,b=texture2D(inkNoise,q*vec2(.033,.171)-vec2(t*.0031,t*.0052)).a;
    float wave=a*.62+b*.38,e=.004+fwidth(wave)*.6;
    paint_=mix(paint_,mix(inkLow,inkMid,.55)*.72,low*low*.50);
    paint_*=mix(.80,1.,smoothstep(.478-e,.478+e,wave));
    paint_=mix(paint_,mix(paint_,inkLow,.60),smoothstep(.604-e,.604+e,wave)*.85);
    // Rain rings.
    vec2 g=q/1.7,c=floor(g+floor(t*1.6)*vec2(.37,.61)),o=vec2(inkRand(c),inkRand(c+5.));float age=fract(t*1.6+o.x),r=length(fract(g+floor(t*1.6)*vec2(.37,.61))-.25-.5*o)*1.7;
    mark_=inkLn(abs(r-age*.55),.02,px_)*(1.-age)*step(.3,o.y)*wet_*(1.-smoothstep(.03,.1,px_));
    inkMirror=2.;
  }else if(mat_==32.){
    // A flower bed: dark leaves with open flowers packed on top.
    vec2 q=w_/.58;q.x+=.5*mod(floor(q.y),2.);
    vec2 c=floor(q),o=vec2(inkRand(c+phase_),inkRand(c+41.)),r=(fract(q)-.3-.4*o)*.58;
    float seen=1.-smoothstep(.10,.34,px_),ang=atan(r.y,r.x),size=(.13+.12*o.y)*(.80+.20*cos(ang*5.+o.x*6.)),d=length(r);
    vec3 leaf_=vec3(.105,.150,.048)*(.75+.6*step(.5,fine_.a)),petal=paint_*(.72+.62*o.x);
    vec3 close_=mix(leaf_,petal,smoothstep(size+px_*.5,size-px_*.5,d));
    close_=mix(close_,vec3(.62,.36,.05),smoothstep(.045+px_*.5,.045-px_*.5,d));
    paint_=mix(mix(leaf_,paint_,.62+.3*(grit_.a-.5)),close_,seen);
    mark_=inkLn(abs(d-size),.012,px_)*seen*.7;
    paint_*=1.-.18*wet_;
  }else if(mat_==33.){
    // Living rock, cut from the same beds as the hill behind it, with grass on its ledges.
    bool top_=abs(F_.y)>.75;float hole_;vec2 lean_;
    vec3 rock_=hillStone(rockFace(bedOf(inkSite),w_.x,grit_.a,mark_,lean_,hole_),inkSite.xz);
    if(top_){
      float g=(grit_.a-.5)*1.2+(fine_.a-.5)*.5+(texture2D(inkNoise,w_*.013).a-.5)+(phase_-128.)/300.,ge=.004+fwidth(g)*.5,c_=smoothstep(-ge,ge,g);
      rock_*=1.10;mark_*=.45*(1.-c_);hole_=0.;
      rock_=mix(rock_,mix(paint_,paint_*vec3(1.22,1.10,.80),smoothstep(.05-ge,.05+ge,g)),c_);
    }else inkTilt=vec3(along_.x,0.,along_.y)*lean_.x+vec3(0.,lean_.y,0.);
    paint_=rock_;hollow_=max(hollow_,hole_);near_=1.-smoothstep(500.,1300.,dist_);
    paint_*=1.-.24*wet_;
  }
  else if(mat_==34.){
    // One slab, broken by weather into uneven pieces. Each piece leans a little its own way, so the light breaks on it.
    float id=phase_/255.,seen=1.-smoothstep(.10,.34,px_);
    vec2 size=vec2(2.5+1.9*fract(id*7.3),1.5+.9*fract(id*13.7)),q=inkAux.xy/size+(vec2(grit_.a,fine_.a)-.5)*.35;
    q.x+=q.y*(fract(id*5.1)-.5)*.9;
    vec2 cell=floor(q),f=fract(q),c1=vec2(0.),c2=vec2(0.);float d1=9.,d2=9.;
    if(seen>0.)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 c=cell+vec2(float(i),float(j)),o=c-cell+.08+.84*vec2(inkRand(c+phase_),inkRand(c+phase_+17.3))-f;float d=dot(o,o);
      if(d<d1){d2=d1;c2=c1;d1=d;c1=c;}else if(d<d2){d2=d;c2=c;}
    }
    float ka=inkRand(c1+phase_*.7),kb=inkRand(c1+c2+phase_*1.3),rim=(sqrt(d2)-sqrt(d1))*size.y*.5;
    mark_=inkLn(rim,.010+.055*fract(kb*7.),px_)*step(kb,.55)*seen*.9;
    // A crack that runs clean through.
    float split=abs(texture2D(inkNoise,vec2(w_.x*.043+id,w_.y*.017)).a-.5);
    mark_=max(mark_,(1.-smoothstep(.0022,.0022+fwidth(split)*.9+.0004,split))*step(.42,id)*seen*.75);
    float wash=texture2D(inkNoise,w_*vec2(.023,.041)+id).a-.5,we=.004+fwidth(wash)*.5;
    paint_*=(.93+.15*id)*mix(.90,1.05,smoothstep(-.018-we,-.018+we,wash))*(1.+.17*(ka-.5)*seen);
    // Some broken edges have been rubbed pale.
    paint_=mix(paint_,paint_*1.20+.010,step(rim,.17)*step(.72,kb)*seen);
    mark_=max(mark_,step(.675,fine_.a)*step(.5,grit_.a)*(1.-smoothstep(.03,.09,px_))*.7);
    inkTilt=vec3(along_.x,0.,along_.y)*(ka-.5)*.42*seen+vec3(0.,(fract(ka*9.)-.5)*.34*seen,0.);
    near_=1.-smoothstep(500.,1300.,dist_);
    paint_*=1.-.24*wet_;
  }
#ifdef INK_RAIL
  else{
    // Cast iron railing. The gaps are cut right through.
    vec2 r=inkAux.xy;float k=r.x/.42,fw=fwidth(k),x=(fract(k)-.5)*.42;
    float bar=abs(x)-.032,ring=abs(length(vec2(x,r.y-.86))-.125)-.026,knot=length(vec2(x,r.y-.40))-.062;
    float d=min(min(r.y>.99?9.:bar+step(.735,r.y)*step(r.y,.985)*9.,ring),knot);
    if(d>px_*.35||fw>.62)discard;
    inkLine=1.;
  }
#endif
}
if(mat_>20.5&&inkFall.x>.04&&px_<.10&&abs(F_.y)>.8){
  // Rain landing: small white rings, two sets out of step.
  float hit_=0.;
  for(int i=0;i<2;i++){
    float beat_=inkAir.z*2.6+float(i)*.5,n=floor(beat_),age=fract(beat_);
    vec2 q=inkSite.xz/1.05+vec2(n*.37+float(i)*.5,n*.61),c=floor(q),o=vec2(inkRand(c+n),inkRand(c+5.3+n));
    float r=length(fract(q)-.25-.5*o)*1.05;
    hit_=max(hit_,max(inkLn(abs(r-.03-age*(.08+.16*o.y)),.010,px_)*.7,(1.-smoothstep(.015,.035+px_,r))*step(age,.4))*(1.-age)*step(fract(o.x*7.7),inkFall.x*.62));
  }
  paint_=mix(paint_,vec3(1.05,1.18,1.36),hit_*.72*(1.-smoothstep(.035,.10,px_))*(1.-.45*night_));
}
// A trace of light from the street on the walls. The rest comes from the map of lamplight.
#ifdef INK_INDOORS
${INDOORS}
#else
warm_+=.10*exp(-max(inkAux.w-1.5,0.)/6.5)*step(mat_,15.5);
#endif
if(mat_>20.5)warm_=inkAux.z;
diffuseColor.rgb=mix(paint_,ink_,max(mark_*near_,edge_*.8*(1.-smoothstep(260.,900.,dist_))));
inkOcc=hollow_;inkWarm=warm_;
// Walls carry their own marks, so they need fewer pen strokes in the shade.
// The ground has its own strokes as well; only grass and earth take the pen.
inkPen*=mat_>39.5?.30:mat_>20.5?(mat_==24.||mat_==26.||mat_>32.5?.45:0.):mat_>.5&&mat_<16.?.42:.8;
#ifdef INK_INDOORS
// Under a roof the same wall is close to the eye and evenly lit: half the strokes are enough.
inkPen*=.55;
#endif
`;

const made: (T.MeshLambertMaterial | undefined)[] = [];
/**
 * The shared material for walls, trim, shutters, cloth, shop goods and the ground.
 * Railings use a second copy, because cutting holes slows down everything drawn with it.
 */
export function masonry(rail = false, indoors = false, home = false) {
  const kind = +rail + 2 * +indoors + 4 * +home;
  if (made[kind]) return made[kind]!;
  const m = inked(new T.MeshLambertMaterial({ side: rail ? T.DoubleSide : T.FrontSide }), { true: true, indoors: indoors || home });
  if (home) m.defines!.INK_HOME = "";
  if (rail) m.defines!.INK_RAIL = "";
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
attribute vec4 tint;attribute vec4 pen;
flat varying vec3 inkMat;varying vec4 inkTone;varying vec4 inkAux;varying vec3 inkFace;
#ifdef INK_HOME
attribute float cell;flat varying float inkCell;
#endif`)
      .replace("#include <project_vertex>", `#include <project_vertex>
inkMat=pen.xzw;inkTone=vec4(pow(tint.rgb,vec3(2.2)),pen.y/255.);
inkAux=vec4(uv/256.,tint.a,inkSite.y);
#ifdef INK_HOME
inkCell=cell;
#endif
#ifdef USE_INSTANCING
inkFace=mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal;
#else
inkFace=mat3(modelMatrix)*objectNormal;
#endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <dithering_pars_fragment>", "#include <dithering_pars_fragment>\n" + PARS + ZONES + ROCK)
      .replace("#include <color_fragment>", PAINT)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(normal+mat3(viewMatrix)*inkTilt);")
      // Lit windows and lamps keep their own colour whatever falls on them.
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
if(inkSet>.01)reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,diffuseColor.rgb*mix(mix(vec3(1.),inkShade+.45,.5),vec3(1.),max(inkAir.x,inkOn)),inkSet);`);
  };
  m.customProgramCacheKey = () => (rail ? "ink-railing" : "ink-masonry") + (indoors ? "-indoors" : "") + (home ? "-home" : "");
  return (made[kind] = m);
}

/** Hand the printed arrays to the graphics card. */
export function printed(p: Printed) {
  const g = new T.BufferGeometry();
  // Stored in centimetres. The mesh scales them back, see Solid.
  if (p.cell) {
    const stream = new T.InterleavedBuffer(p.position, 4);
    g.setAttribute("position", new T.InterleavedBufferAttribute(stream, 3, 0));
    g.setAttribute("cell", new T.InterleavedBufferAttribute(stream, 1, 3));
  } else g.setAttribute("position", new T.BufferAttribute(p.position, 4));
  g.setAttribute("normal", new T.BufferAttribute(p.normal, 4, true));
  g.setAttribute("tint", new T.BufferAttribute(p.tint, 4, true));
  g.setAttribute("pen", new T.BufferAttribute(p.pen, 4));
  g.setAttribute("uv", new T.BufferAttribute(p.uv, 2));

  g.setIndex(new T.BufferAttribute(p.index, 1));
  if (p.bounds) {
    const [a,b,c,x,y,z] = p.bounds;
    g.boundingBox = new T.Box3(new T.Vector3(a,b,c), new T.Vector3(x,y,z));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  } else g.computeBoundingSphere();
  return g;
}
/** A finished mesh, put back where it was drawn. */
export function solid(p: Printed, shadow = true, rail = false) {
  const m = new T.Mesh(printed(p), masonry(rail));
  m.position.set(...p.centre);
  m.scale.setScalar(0.01);
  m.castShadow = shadow;
  m.receiveShadow = true;
  m.updateMatrix();
  m.matrixAutoUpdate = false;
  return m;
}
