/**
 * How things found indoors are drawn: patterned tile, shelves of books, woven
 * rugs, lit screens, machines with small lights, chalk and paper. It is a part of
 * the masonry shader, used only for rooms that stand open to the reader.
 */
export const INDOORS = /* glsl */ `
if(mat_>39.5){
  hollow_=inkTone.a;near_=1.;mark_=0.;
  vec2 u=inkAux.xy;float fu=max(fwidth(u.x),fwidth(u.y))+1e-4;
  if(mat_==40.){
    // Cement tile: an eight-point star on each, and a small dark square where four meet.
    vec2 g=w_/.86,f=fract(g)-.5,a=abs(f);float fw=max(fwidth(g.x),fwidth(g.y)),seen=1.-smoothstep(.16,.5,fw);
    float star=min(max(a.x,a.y),(a.x+a.y)*.707),d=a.x+a.y;
    vec3 pale=mix(paint_,vec3(.70,.56,.38),.74),deep=mix(paint_*.36,ink_,.25),tile=pale;
    tile=mix(tile,paint_,1.-smoothstep(.29-fw,.29+fw,star));
    tile=mix(tile,pale,1.-smoothstep(.16-fw,.16+fw,star));
    tile=mix(tile,deep,1.-smoothstep(.07-fw,.07+fw,length(f)));
    tile=mix(tile,deep,smoothstep(.80-fw,.80+fw,d));
    paint_=mix(mix(pale,paint_,.42),tile,seen);
    paint_*=1.-.10*smoothstep(.54,.56,grit_.a);
    mark_=max(inkLn(.5-max(a.x,a.y),.012,fw),inkLn(abs(star-.29),.007,fw)*.8)*seen*.62;
  }else if(mat_==41.){
    // A packed shelf. u.x runs along it, u.y counts shelves. Every book has its own height, cloth and gilt.
    float row=floor(u.y),v=(fract(u.y)-.10)/.90,x=u.x/.105+row*37.,i=floor(x),f=fract(x),fw=fwidth(x);
    float pair=floor(x*.5),wide=inkRand(vec2(pair+9.,row+phase_)),r=inkRand(vec2(i,row+phase_));
    if(wide>.60){i=pair+500.;f=fract(x*.5);r=fract(wide*17.3);fw*=.5;}
    float tall=.58+.34*fract(r*7.3),slot=step(.94,fract(r*23.1)),on=step(v,tall)*step(0.,v)*(1.-slot);
    vec3 c=r<.17?vec3(.36,.045,.045):r<.33?vec3(.03,.17,.18):r<.47?vec3(.55,.29,.05):r<.60?vec3(.66,.52,.32):r<.74?vec3(.045,.06,.19):r<.86?vec3(.20,.22,.05):vec3(.42,.13,.05);
    float gilt=max(step(abs(v-tall*.80),.020),max(step(abs(v-tall*.74),.010),step(abs(v-tall*.16),.014)))*step(.35,fract(r*41.));
    c=mix(c*(.85+.4*fract(r*5.7)),vec3(.72,.46,.14),gilt*(1.-smoothstep(.02,.06,fwidth(v))));
    float round_=smoothstep(.0,.25,f)*smoothstep(1.,.80,f);
    paint_=mix(ink_*1.15+paint_*.05,c*mix(.72,1.08,round_),on);
    mark_=max(inkLn(min(f,1.-f),.05,fw)*on,inkLn(abs(v-tall),.012,fwidth(v))*(1.-slot))*(1.-smoothstep(.25,.8,fw))*.85;
  }else if(mat_==42.){
    // A knotted rug: a field of small flowers, a medallion and three borders. Its half size comes in the phase.
    vec2 h=vec2(mod(phase_,16.),floor(phase_/16.))*.25,q=u,a=abs(q);float e=min(h.x-a.x,h.y-a.y),fw=px_;
    vec3 gold=vec3(.62,.34,.09),cream=vec3(.68,.54,.36),night=vec3(.030,.045,.095);
    vec2 g=abs(fract(q/.30+vec2(.5*mod(floor(q.y/.30),2.),0.))-.5);
    vec3 c=mix(paint_,gold,step(g.x+g.y,.20)*(1.-smoothstep(.06,.16,fw)));
    float m=a.x/(h.x*.52)+a.y/(h.y*.60)+.05*sin(atan(q.y,q.x)*16.);
    c=mix(c,cream,step(m,1.));c=mix(c,night,step(m,.93));c=mix(c,paint_*1.15,step(m,.62));c=mix(c,gold,step(m,.55));c=mix(c,night,step(m,.24));
    float run=h.x-a.x<h.y-a.y?q.y:q.x,zig=abs(fract(run/.26)-.5)*.30;
    c=mix(c,cream,step(e,.52));c=mix(c,night,step(e,.47));
    c=mix(c,paint_*1.1,step(abs(e-.30)+zig*.6,.12)*(1.-smoothstep(.06,.16,fw)));
    c=mix(c,gold,step(e,.13));c=mix(c,paint_*.62,step(e,.08));
    paint_=c*(1.-.12*smoothstep(.52,.54,grit_.a));
    mark_=max(inkLn(abs(e-.47),.012,fw),inkLn(abs(e-.13),.012,fw))*.6;
  }else if(mat_==43.){
    // A lit screen. 0 code, 1 a chart, 2 a game, 3 sound.
    float kind=mod(phase_,4.),id=floor(phase_/4.),seen=1.-smoothstep(.02,.07,fu);
    vec3 g=paint_*.09+vec3(.006,.012,.026);
    if(kind<.5){
      float r=floor(u.y*13.),f=fract(u.y*13.),in_=.05+.07*floor(inkRand(vec2(r,id))*4.),end=in_+.16+.62*inkRand(vec2(r,id+7.));
      float c=floor(u.x*9.+r*1.7),word=step(.16,fract(u.x*9.+r*1.7));
      float on=step(in_,u.x)*step(u.x,min(end,.95))*step(.28,f)*step(f,.72)*word*step(.5,r)*step(r,11.5)*step(.12,inkRand(vec2(r+3.,id)));
      vec3 h=mix(paint_,vec3(1.,.74,.36),step(.66,inkRand(vec2(c,r+id))));h=mix(h,vec3(.85,.90,1.),step(.86,inkRand(vec2(c+5.,r+id))));
      g+=paint_*.13*(1.-seen);g=mix(g,h,on*seen);
    }else if(kind<1.5){
      float k=u.x*8.,c=floor(k),h=.20+.55*inkRand(vec2(c,id));
      g=mix(g,paint_*.85,step(.22,fract(k))*step(u.y,h)*step(.10,u.y)*step(.5,c)*step(c,6.5));
      g=mix(g,vec3(1.,.80,.42),inkLn(abs(u.y-(.50+.20*sin(u.x*7.+id)+.10*sin(u.x*17.))),.016,fu)*step(.08,u.x)*step(u.x,.92));
    }else if(kind<2.5){
      vec2 q=u-vec2(.5,.58);float d=length(q*vec2(1.3,1.)),z=.46-u.y;
      g=mix(vec3(.13,.02,.20),vec3(.62,.10,.26),smoothstep(1.,.46,u.y));
      g=mix(g,mix(vec3(1.,.70,.20),vec3(1.,.22,.30),smoothstep(.18,-.12,q.y)),step(d,.27)*max(step(.0,q.y),step(.34,fract(u.y*18.))));
      if(z>0.){float k=(u.x-.5)/max(z,.015)*.32,l=.55/max(z,.02)-inkAir.z*1.4;
        g=mix(vec3(.035,.012,.085),vec3(.20,.85,1.),max(inkLn(abs(fract(k)-.5),.05,fwidth(k)),inkLn(abs(fract(l)-.5),.10,fwidth(l)))*(1.-smoothstep(.3,.9,fwidth(l)))*.85);}
    }else{
      float k=u.x*18.,c=floor(k),h=.10+.34*abs(sin(c*1.7+id+inkAir.z*(1.1+1.6*fract(c*.37))));
      g=mix(g,mix(paint_,vec3(1.,.56,.20),step(.22,abs(u.y-.5))),step(.25,fract(k))*step(abs(u.y-.5),h));
    }
    paint_=g+paint_*.045*step(.52,fract(u.x*.6+u.y*.35));
    inkSet=1.;hollow_=0.;
  }else if(mat_==44.){
    // Machines in a rack: u.y counts units. Each has vents and a few small lights that blink.
    float r=floor(u.y),f=fract(u.y),fw=fwidth(u.y)+1e-4,id=inkRand(vec2(r,phase_)),fx=fwidth(u.x)+1e-4;
    vec3 body=paint_*(.70+.55*id);
    float plate=step(.10,f)*step(f,.92)*step(.04,u.x)*step(u.x,.96);
    body=mix(paint_*.35,body,plate);
    float vent=step(.09,u.x)*step(u.x,.56)*step(.30,f)*step(f,.72)*step(id,.74);
    body=mix(body,ink_,vent*mix(step(.5,fract(u.x*34.)),.5,smoothstep(.010,.024,fx))*.85);
    float k=(u.x-.64)/.05,c=floor(k),beat=step(.30,inkRand(vec2(c+r*7.,floor(inkAir.z*(1.+2.*fract(id*9.)))+phase_)));
    float led=step(length(vec2(fract(k)-.5,(f-.52)*2.6)),.40)*step(0.,c)*step(c,5.5)*beat;
    vec3 hue=mix(vec3(.16,1.15,.62),vec3(1.2,.55,.10),step(.76,inkRand(vec2(c,r+phase_))));
    paint_=mix(body,hue,led);inkSet=led;
    mark_=inkLn(min(f,1.-f),.03,fw)*.8*(1.-led);
  }else if(mat_==45.){
    // A blackboard: axes, a curve through its points, and somebody's working on the right.
    paint_*=1.+.28*smoothstep(.50,.62,texture2D(inkNoise,w_*vec2(.31,.13)).a);
    float ax=max(inkLn(abs(u.x-.09),.004,fu)*step(.12,u.y)*step(u.y,.92),inkLn(abs(u.y-.14),.005,fu)*step(.07,u.x)*step(u.x,.60));
    float y=.17+.64*(1.-exp(-(u.x-.09)*5.4))+.012*sin(u.x*60.),in_=step(.09,u.x)*step(u.x,.58),curve=inkLn(abs(u.y-y),.007,fu)*in_;
    vec2 g=vec2(u.x*24.,u.y*15.),c=floor(g);float dots=step(length(fract(g)-.5),.17)*step(.60,inkRand(c+phase_))*in_*step(abs(u.y-y),.13);
    float r=floor(u.y*8.),f=fract(u.y*8.),word=step(.66,u.x)*step(u.x,.72+.23*inkRand(vec2(r,phase_)))*step(.25,f)*step(f,.72)*step(.5,r)*step(r,6.5)*step(.42,inkRand(floor(vec2(u.x*80.,u.y*40.))+phase_));
    paint_=mix(paint_,vec3(.82,.80,.70),max(max(ax,curve),max(dots,word))*(.62+.38*step(.5,fine_.a)));
  }else{
    // A sheet of paper somebody worked on: words, a plan, a view, or a wireframe.
    float k=mod(phase_,5.),r=floor(u.y*9.),f=fract(u.y*9.),seen=1.-smoothstep(.03,.10,fu);
    if(k<1.5)mark_=step(.36,f)*step(f,.62)*step(.12,u.x)*step(u.x,.40+.46*inkRand(vec2(r,phase_)))*step(.5,r)*step(r,7.5)*seen*.62;
    else if(k<2.5){float d=length((u-.5)*vec2(1.,1.3));paint_=mix(paint_,paint_*vec3(.95,.40,.20),step(d,.17));mark_=max(inkLn(abs(d-.30),.012,fu),inkLn(abs(d-.17),.012,fu))*.8;}
    else if(k<3.5){float h=.40+.16*sin(u.x*6.+phase_)+.07*sin(u.x*17.);paint_=mix(paint_,paint_*vec3(.30,.52,.60),step(u.y,h));mark_=inkLn(abs(u.y-h),.014,fu)*.8;}
    else{vec2 g=abs(u-vec2(.5,.62));float a=max(g.x-.34,g.y-.22),b=max(abs(u.x-.32)-.16,abs(u.y-.22)-.10),c=max(abs(u.x-.70)-.14,abs(u.y-.22)-.10);
      paint_=mix(paint_,paint_*vec3(.38,.62,.62),step(a,0.));mark_=max(inkLn(abs(a),.010,fu),max(inkLn(abs(b),.010,fu),inkLn(abs(c),.010,fu)))*.8;}
  }
}
`;
