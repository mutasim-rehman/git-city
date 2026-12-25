import * as T from "three";
import { INK_PARS, POOLS, inkUniforms } from "@/ink/language";
import { BEND_GLSL, bendState } from "./bend";

/**
 * Solid drawn clouds with an ink edge: dust behind a wheel, spray at the foot of a
 * waterfall. They change shape eleven times over a life, the way drawn smoke does.
 * Dust and smoke are one cloud each, froth is a heap of small balls. Water torn off
 * a tyre is drawn in another way, see `wakes` below.
 */
const CLOUD_V = BEND_GLSL + /* glsl */ `
attribute vec4 spot;   // place, size
attribute vec4 life;   // time left, seed, drift to one side
varying vec2 at;varying vec4 own;varying float vDeep;
void main(){
  own=life;at=position.xy;
  vec3 world=bendWorld(spot.xyz);
  vec3 to=cameraPosition-world,right=normalize(vec3(to.z,0.,-to.x)),up=normalize(vec3(0.,1.,0.)+.45*normalize(vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y)));
  float t=1.-life.x,grow=spot.w*(.45+.85*(1.-pow(1.-t,3.)));
  world+=right*position.x*grow*1.35+up*(position.y+.72)*grow;
  vec4 p=viewMatrix*vec4(world,1.);
  vDeep=-p.z;
  gl_Position=life.x>0.?projectionMatrix*p:vec4(2.,2.,2.,1.);
}`;
const CLOUD_F = INK_PARS + /* glsl */ `
varying vec2 at;varying vec4 own;varying float vDeep;
uniform vec3 tint,lightFrom;uniform float rimAt,balls,pen;
vec2 h2(vec2 n){n=vec2(dot(n,vec2(127.1,311.7)),dot(n,vec2(269.5,183.3)))+floor(own.y*97.)*3.7;return fract(sin(n)*43758.5453);}
// A heap of small round puffs that thins out into single balls. Negative inside.
float heap(vec2 p,float t){
  float d=9.;vec2 g=p*balls,base=floor(g);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 id=base+vec2(float(i),float(j)),h=h2(id),c=(id+.5+(h-.5)*.76)/balls;
    float e=1.-length((c-vec2(0.,-.66))*vec2(1.02,.80)*(.45+1.7/balls));
    float r=(.40+.42*h.x)*smoothstep(-.02,.42,e+.16*(h.y-.5));
    r=max(r,.13*step(.72,h.y)*step(-.32,e));
    r*=1.-smoothstep(.34+.40*h.y,.62+.42*h.y,t);
    c.y=max(c.y,-.69+r/balls);
    if(r>.05)d=min(d,length(p-c)-r/balls);
  }
  return d;
}
float curls=9.;
// One cloud the way a pen draws it: heads side by side on the ground, more on top. The word curls holds the way to the nearest
// line inside, where one head lies before another.
float cloud(vec2 p,float t){
  float d=9.,up=smoothstep(0.,.30,t),gone=smoothstep(.44,1.,t);vec3 c[8];
  for(int i=0;i<8;i++){
    float a=float(i)/7.,arch=sin(a*3.1416);vec2 h=h2(vec2(float(i),4.));
    float r=(.14+.13*h.y+.15*arch)*(.3+.7*up)*(1.-gone*(.50+.85*h.x));
    c[i]=vec3((a-.5)*1.36+(h.x-.5)*.18,-.72+max(r,0.)*.75+(.08+.46*h.x)*arch*up+.16*gone,r);
    if(r>.02)d=min(d,length(p-c[i].xy)-r);
  }
  curls=9.;
  if(d<-.03)for(int i=0;i<8;i++){
    vec2 q=p-c[i].xy;float l=length(q);
    if(c[i].z>.09&&dot(q,vec2(-.34,.94))>l*(.50+.30*fract(own.y*31.+float(i)*.37)))curls=min(curls,abs(l-c[i].z));
  }
  return d;
}
float shape(vec2 p,float t){
#ifdef CLOUD
  return cloud(p,t);
#else
  return heap(p,t);
#endif
}
void main(){
  float t=1.-own.x,beat=floor(t*11.);
  // Redrawn a few times a second, like a hand-made film.
  vec2 p=at+.022*vec2(sin(beat*2.3+own.y*9.),cos(beat*1.7+own.y*5.));
  float d=shape(p,t);
  if(d>0.)discard;
  float px=fwidth(at.y),line=curls;
  vec2 L=normalize(lightFrom.xy+vec2(1e-4,.35));
  float under=shape(p-L*.15,t);
  vec3 lit=tint*inkSun,shade=tint*mix(inkShade,inkBounce,.34);
  vec3 col=mix(lit,mix(lit,shade,.62),step(0.,under));
  col+=tint*inkLamp*.10;
  float press=texture2D(inkNoise,at*.37+own.y).a;
  float rim=(1.-smoothstep(px*.9,px*2.1,-d))*pen*smoothstep(.28,.52,press)*(1.-smoothstep(rimAt*.38,rimAt,vDeep));
  rim=max(rim,(1.-smoothstep(px*.7,px*1.6,line))*(1.-smoothstep(.012,.034,px))*pen*.8);
  col=mix(col,mix(inkInk,shade,.30),rim*.8);
  gl_FragColor=vec4(col,inkMark(tint,0.,0.));
}`;

/** Room for `count` clouds. Fill `spot` and `life`, then mark them for update. With `balls` they are froth, more balls to each heap. */
export function puffs(count: number, tint: T.ColorRepresentation, rimAt = 80, balls = 0, pen = 1) {
  const flat = new T.PlaneGeometry(2, 1.7), shape = new T.InstancedBufferGeometry();
  shape.index = flat.index;
  shape.setAttribute("position", flat.getAttribute("position"));
  const spot = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage),
    life = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
  shape.setAttribute("spot", spot);
  shape.setAttribute("life", life);
  shape.instanceCount = count;
  const paint = new T.ShaderMaterial({ uniforms: { ...inkUniforms, bendState, tint: { value: new T.Color(tint) }, lightFrom: { value: new T.Vector3(0.6, 0.8, 0) }, rimAt: { value: rimAt }, balls: { value: balls || 3.1 }, pen: { value: pen } }, defines: balls ? {} : { CLOUD: 1 }, vertexShader: CLOUD_V, fragmentShader: CLOUD_F, side: T.DoubleSide, transparent: true, blending: T.NoBlending, depthWrite: false });
  return { shape, spot, life, paint };
}

/**
 * Water torn off a tyre on a wet road: a low veil that streams away behind the
 * wheel, see-through, with a bright torn edge on top and a few drops that have come
 * loose. It adds its light to whatever lies behind it, so the order in which veils
 * are drawn does not matter, and it is as dark as the night and as warm as the lamps
 * around it. Seen from the side it is long and thin, seen from behind it is a fan.
 */
const WAKE_V = BEND_GLSL + /* glsl */ `
attribute vec4 spot;   // where the tyre left it, height
attribute vec4 life;   // time left, seed, length, width
attribute vec3 way;    // back along the road
uniform sampler2D inkPools;uniform vec4 inkAir,inkBeamAt[2],inkBeamTo[2];uniform vec3 inkBeamHue[2],inkSun,inkShade,inkBounce,inkLamp,tint;
varying vec2 at,size;varying vec4 own;varying vec3 body,crest;
void main(){
  float t=1.-life.x,grow=1.-(1.-t)*(1.-t)*(1.-t),tall=spot.w*(.50+.50*grow),far=life.z*(.45+.55*grow),wide=life.w*(.55+.75*grow);
  vec3 mid=spot.xyz+way*far*.5,world=bendWorld(mid),to=cameraPosition-world,right=normalize(vec3(to.z,0.,-to.x));
  vec3 up=normalize(vec3(0.,1.,0.)+.30*vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y));
  // How much of its length the eye sees. From straight behind only the width is left.
  float turn=clamp(dot(way,right)*1.7,-1.,1.);
  vec3 across=way*far*.5*turn+right*wide*.5;
  size=vec2(length(across),tall);
  at=vec2(position.x,position.y);own=vec4(t,life.y,turn,0.);
  world+=across*position.x+up*position.y*tall;
  // Lamps of the street, then the two lamps that move.
  vec4 pool=textureLod(inkPools,(mid.xz-vec2(${POOLS.x.toFixed(1)},${POOLS.z.toFixed(1)}))/vec2(${POOLS.w.toFixed(1)},${POOLS.d.toFixed(1)}),0.);
  float most=max(pool.r,max(pool.g,pool.b));
  vec3 lamps=pool.rgb/max(most,.004)*smoothstep(.04,.80,most*2.)*.55*inkLamp.r;
  for(int i=0;i<2;i++){
    vec3 d=inkBeamAt[i].xyz-world;float r=length(d),k=max(0.,1.-r/inkBeamAt[i].w),c=inkBeamTo[i].w;
    lamps+=inkBeamHue[i]*k*k*smoothstep(c-.35,c+(1.-c)*.42,dot(-d/max(r,.01),inkBeamTo[i].xyz))*.5;
  }
  vec3 dim=mix(inkShade,inkBounce,.3);
  // Seen along the road many veils stand one behind the other, so each one gives less.
  float share=mix(.42,1.,abs(turn));
  body=tint*(dim*.72+lamps*.36)*share;
  crest=tint*(mix(dim,inkSun,.40)*.95+lamps*.80)*mix(.62,1.,abs(turn));
  gl_Position=life.x>0.?projectionMatrix*viewMatrix*vec4(world,1.):vec4(2.,2.,2.,1.);
}`;
const WAKE_F = /* glsl */ `
uniform sampler2D inkNoise;
varying vec2 at,size;varying vec4 own;varying vec3 body,crest;
void main(){
  float t=own.x,k=abs(own.z),b=at.x*(own.z<0.?-1.:1.),u=.5+.5*b,seed=own.y;
  // Every thread of water starts where the tyre meets the road. From the side it climbs a little, then bends over and runs level.
  vec2 p=vec2((b+k)*size.x,at.y*size.y);
  float r=length(p),a=mix(atan(p.y,p.x+.12),1.5*p.y/(.16+.55*pow(max(p.x,0.),.60)),k);
  float slow=texture2D(inkNoise,vec2(a*.30+seed*5.,r*.045-t*.10+seed)).a-.54,quick=texture2D(inkNoise,vec2(a*.95+seed*9.,r*.075-t*.22+seed*3.)).a-.54;
  float side=smoothstep(-.02,.26,u)*(1.-.80*smoothstep(.22,1.,u)),behind=sqrt(max(0.,1.-b*b))*.92;
  float top=mix(behind,side,k)*(.74+1.25*slow+mix(.22,.70,k)*quick)*(1.-.45*t*t),e=top-at.y,px=fwidth(at.y)+1e-4;
  float soft=max(px,.035),in_=smoothstep(-soft*.5,soft,e);
  float foot=smoothstep(0.,.20,at.y),tail=1.-smoothstep(.45,1.,u)*k,old=(1.-t)*smoothstep(0.,.08,t);
  float thread=mix(.45,smoothstep(.02,.07,quick+.10*slow),smoothstep(.10,.60,r)),rim=in_*(1.-smoothstep(px*1.2,px*1.2+.07,e));
  float veil=in_*foot*tail*old;
  vec3 col=body*veil*(.42+.70*thread)+crest*rim*tail*old*foot*.62;
  // A few drops above the edge, thin and drawn out along the way they fly.
  vec2 g=vec2(p.x*2.6+t*1.5,(p.y+p.x*.10)*6.5-t*1.2)+seed*17.,c=floor(g);vec2 h=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453);
  float drop=1.-smoothstep(.0,1.,(length((g-c-.3-.4*h)*vec2(.95,1.))-.03-.07*h.x)/max(fwidth(g.y),.02));
  drop*=step(.62,h.y)*smoothstep(-.42,-.30,e)*(1.-smoothstep(-.06,0.,e))*old*foot;
  col+=crest*drop*.6;
  float much=max(col.r,max(col.g,col.b));
  if(much<.004)discard;
  // Where there is water in the air the wet road no longer mirrors the street and the pen draws no edge round it. Everything else keeps its mark.
  gl_FragColor=vec4(min(col,vec3(.95)),veil+rim>.16?.30:99.);
}`;

/** Room for `count` veils of water. Fill `spot`, `life` and `way`, then mark them for update. */
export function wakes(count: number, tint: T.ColorRepresentation) {
  const flat = new T.PlaneGeometry(2.1, 1.3).translate(0, 0.65, 0), shape = new T.InstancedBufferGeometry();
  shape.index = flat.index;
  shape.setAttribute("position", flat.getAttribute("position"));
  const [spot, life, way] = ([["spot", 4], ["life", 4], ["way", 3]] as const).map(([name, n]) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(count * n), n).setUsage(T.DynamicDrawUsage);
    shape.setAttribute(name, a);
    return a;
  }) as [T.InstancedBufferAttribute, T.InstancedBufferAttribute, T.InstancedBufferAttribute];
  shape.instanceCount = count;
  const paint = new T.ShaderMaterial({
    uniforms: { ...inkUniforms, bendState, tint: { value: new T.Color(tint) } }, vertexShader: WAKE_V, fragmentShader: WAKE_F, side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendEquationAlpha: T.MinEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor,
  });
  return { shape, spot, life, way, paint };
}
