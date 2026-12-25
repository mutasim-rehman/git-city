import * as T from "three";
import { INK_PARS, inkUniforms } from "@/ink/language";
import { BEND_GLSL, bendState } from "./bend";

/**
 * Solid drawn clouds with an ink edge: dust behind a wheel, water thrown up by a
 * tyre, spray at the foot of a waterfall. They change shape eleven times over a
 * life, the way drawn smoke does. Dust and smoke are one cloud each, froth is a
 * heap of small balls.
 */
const CLOUD_V = BEND_GLSL + /* glsl */ `
attribute vec4 spot;   // place, size
attribute vec4 life;   // time left, seed, drift to one side, 1 for a splash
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
// Water thrown up and outwards: froth at the foot, a ragged sheet above, drops ahead of it.
float splash(vec2 p,float t){
  vec2 q=p-vec2(0.,-.70);q.x-=sign(own.z)*q.y*.75;
  float a=atan(q.y,q.x)*3.4,r=length(q*vec2(.80,1.35)),id=floor(a),k=abs(fract(a)-.5)*2.;
  float n=h2(vec2(id,3.)).x,b=fract(a*2.3+.3),m=h2(vec2(floor(a*2.3+.3),9.)).y;
  float R=(.30+.40*n)*(1.-.46*k*k)+.15*m*(1.-4.*(b-.5)*(b-.5));
  R*=smoothstep(0.,.25,t)*(1.-.8*smoothstep(.40,1.,t));
  float d=min(r-R,heap(vec2(p.x*1.1,p.y*1.9+.60),t*.8+.12)/1.5);
  vec2 g=p*7.5,base=floor(g);
  for(int j=0;j<=1;j++)for(int i=0;i<=1;i++){
    vec2 c=base+vec2(float(i),float(j)),h=h2(c+17.);
    if(h.y>.66&&r<R+.40)d=min(d,length((g-c-.2*h)*vec2(1.,.62))/7.5-.026*h.x-.005);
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
  if(own.w>.5)return splash(p,t);
#ifdef CLOUD
  return cloud(p,t);
#else
  return heap(p,t);
#endif
}
void main(){
  float t=1.-own.x,water=own.w,beat=floor(t*11.);
  // Redrawn a few times a second, like a hand-made film.
  vec2 p=at+.022*vec2(sin(beat*2.3+own.y*9.),cos(beat*1.7+own.y*5.));
  float d=shape(p,t);
  if(d>0.)discard;
  float px=fwidth(at.y),line=curls;
  vec2 L=normalize(lightFrom.xy+vec2(1e-4,.35));
  float under=shape(p-L*mix(.15,.07,water),t);
  vec3 lit=tint*inkSun,shade=tint*mix(inkShade,inkBounce,.34);
  vec3 col=mix(lit,mix(lit,shade,mix(.62,.5,water)),step(0.,under));
  if(water>.5){
    vec2 q=at-vec2(0.,-.70);q.x-=sign(own.z)*q.y*.75;
    col=mix(col,mix(lit,shade,.62),.75*smoothstep(.50,.56,texture2D(inkNoise,vec2(atan(q.y,q.x)*.62+own.y,length(q)*.10+beat*.05)).a));
  }
  col+=tint*inkLamp*.10;
  float press=texture2D(inkNoise,at*.37+own.y).a;
  float rim=(1.-smoothstep(px*.9,px*2.1,-d))*pen*smoothstep(.28,.52,press)*(1.-smoothstep(rimAt*.38,rimAt,vDeep))*(1.-.6*water);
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
