import * as T from "three";
import { seen } from "../palette";
import { STRATA } from "./strata";
import { BAND, BED } from "./zones";

/** A colour as shader text. Give it the way it should look in the late sun. */
export const ink3 = (hex: string) => { const c = new T.Color(seen(hex)); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

/**
 * Banded rock. Hills and cliff pieces share it, so a cliff beside the road and
 * the mountain behind it are cut from the same stone.
 */
export const ROCK = /* glsl */ `
float landRand(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float landLn(float d,float w,float px){return 1.-smoothstep(w-px*.5,w+px*.5,d);}
vec3 strata(float band){
  float k=mod(band+3.*floor(band/8.),8.);
  return ${STRATA.slice(0, 7).map((c, i) => `k<${i + 0.5}?${ink3(c)}:`).join("")}${ink3(STRATA[7]!)};
}
/** The hill of Genesis Heights is one warm stone, the same as its walls. Its beds show as light and shade, not as stripes. */
vec3 hillStone(vec3 rock,vec2 at){float e=estate(at);return e>.001?mix(rock,${ink3("#bd9069")}*(.74+.62*dot(rock,vec3(.4,.4,.2))),.78*e):rock;}
/**
 * h runs up through the beds, u along the face. Returns the paint. ink is the
 * pen, lean the small turn of each block, shade the hollow under a ledge.
 */
vec3 rockFace(float h,float u,float grit,out float ink,out vec2 lean,out float shade){
  float fh=max(fwidth(h),1e-4),fu=max(fwidth(u),1e-4);
  h+=7.*sin(h*.047)+2.6*sin(h*.131+1.7)+(grit-.5)*.9;fh*=1.15;
  float row=floor(h/${BED.toFixed(2)}),f=fract(h/${BED.toFixed(2)}),band=floor(row/${BAND.toFixed(1)});
  // Lines closer than about seven dots apart would only make a grey pattern, so they go first.
  float near=1.-smoothstep(.055,.15,fh/${BED.toFixed(2)}),mid=1.-smoothstep(.055,.17,fh/${(BED * BAND).toFixed(2)});
  // Further off the beds show in some places only, as an artist would suggest them.
  float some=texture2D(inkNoise,vec2(u*.0019+.31,h*.0043)).a-.5+.35*(texture2D(inkNoise,vec2(u*.0083,h*.017)).a-.5),se=.004+fwidth(some)*.5;
  some=mix(smoothstep(.012-se,.012+se,some),1.,near);
  // From far off the bands join into broad washes, so a mountain never looks striped.
  float broad=floor((h+31.)/74.),deep=landRand(vec2(broad,5.));
  vec3 calm=deep<.36?${ink3("#a65f4c")}:deep<.68?${ink3("#b97750")}:${ink3("#94524c")};
  vec3 paint=mix(calm,strata(band),mid*mix(.16,.78,some));
  // Blocks, each a little different and turned a little its own way.
  float wide=5.+7.*landRand(vec2(row,3.)),x=u/wide+landRand(vec2(row,7.))*9.,col=floor(x),g=fract(x),id=landRand(vec2(col,row));
  paint*=1.+near*(.30*(id-.5)+step(.86,id)*.10);
  float big=landRand(vec2(floor(u/26.+band*.37),band));
  lean=vec2((id-.5)*1.15,(landRand(vec2(col+5.,row))-.5)*.7)*near+vec2((big-.5)*1.0,0.)*mid*(1.-near);
  // A dark foot below each ledge, a pale lip above it.
  shade=near*(.62*(1.-smoothstep(.05,.13,f))*step(.25,landRand(vec2(row,21.))));
  paint*=1.+.16*near*smoothstep(.80,.86,f);
  float line=landLn(min(f,1.-f)*${BED.toFixed(2)},.055+.10*landRand(vec2(floor(u/11.),row)),fh)*near;
  float joint=landLn(min(g,1.-g)*wide,.05+.06*id,fu)*step(.30,landRand(vec2(col,row+17.)))*(1.-smoothstep(.25,1.1,fu));
  float seam=landLn(min(fract(h/${(BED * BAND).toFixed(2)}),1.-fract(h/${(BED * BAND).toFixed(2)}))*${(BED * BAND).toFixed(2)},.22,fh)*(1.-smoothstep(.05,.14,fh/${(BED * BAND).toFixed(2)}))*(1.-near)*some*.7;
  // Cracks wander off the joints.
  float crack=landLn(abs(texture2D(inkNoise,vec2(u*.031+row*.13,h*.047)).a-.5),.0035,fwidth(grit)*.02+.0035)*step(.55,grit)*near;
  ink=max(max(line*.86,joint*.78),max(seam,crack*.55));
  return paint;
}
`;
