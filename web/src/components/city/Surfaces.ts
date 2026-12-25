import * as T from "three";
import { painterlyCompile } from "./painterly";

// Linear data, common to the road, masonry, terrain, water and wind shaders.
// RG = independent slopes, B = aggregate, A = periodic multi-scale wear.
function surfaceAtlas() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4);
  let state = 271828;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const field = Float32Array.from({ length: n * n }, random);
  function noise(x: number, y: number, period: number) {
    const u = Math.floor(x),
      v = Math.floor(y);
    const at = (i: number, j: number) => field[(i % period) + n * (j % period)];
    const a = T.MathUtils.smoothstep(x - u, 0, 1),
      b = T.MathUtils.smoothstep(y - v, 0, 1);
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(u, v), at(u + 1, v), a),
      T.MathUtils.lerp(at(u, v + 1), at(u + 1, v + 1), a),
      b,
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = x + y * n;
      const f = (s: number) => noise(x / s, y / s, n / s);
      pixels.set(
        [
          255 * random(),
          255 * random(),
          255 * field[i],
          255 * (0.5 * f(32) + 0.27 * f(16) + 0.15 * f(8) + 0.08 * f(4)),
        ],
        i * 4,
      );
    }
  const map = new T.DataTexture(pixels, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export const grain = { value: surfaceAtlas() };
export const rainfall={value:0},windStrength={value:0},wet = { value: 0 },
  seconds = { value: 0 },
  daylight = { value: 1 };
export const skyLow = { value: new T.Color("#DDE8E0") },
  skyHigh = { value: new T.Color("#3F86BE") },
  sunGlow = { value: new T.Color("#FFF1D6") };
// The painted clouds, shared with anything that mirrors the sky.
const clear = new T.DataTexture(new Uint8Array(4), 1, 1);
clear.needsUpdate = true;
export const cloudMap: { value: T.Texture } = { value: clear },
  cloudLit = { value: new T.Color(2, 2, 2) },
  cloudShade = { value: new T.Color(0.6, 0.8, 1.2) };
export const sunVector = { value: new T.Vector3(1, 1, -1).normalize() };
/** How far the car is from the camera. Leaves in between are left out. 0 draws them all. */
export const eyeLine = { value: 0 };
export const CLEAR_VIEW = `uniform float eyeLine;
void clearView(vec3 v,float rough){
  if(eyeLine<=0.||v.z>eyeLine-1.)return;
  // Wide at the lens, so no loose leaf hangs in the corner, and car-sized at the car.
  if(length(v.xy*vec2(.7,1.))<mix(7.5,3.3,clamp(v.z/eyeLine,0.,1.))+2.*rough)discard;
}
`;

type Shader = T.WebGLProgramParametersWithUniforms;
export function groundFinish(shader: Shader) {
  Object.assign(shader.uniforms, { grain, wet, seconds,rainfall });
  shader.vertexShader =
    `varying vec3 site; varying vec3 stripInfo;
` +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
 #ifdef USE_INSTANCING
   site=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
   vec2 dims=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
   float side=dims.x<dims.y?position.x:position.z;
   float width=min(dims.x,dims.y);
   stripInfo=vec3(side*width,width,step(.99,normal.y)*step(14.,width)*step(site.y,.08)*step(.01,site.y));
 #else
   site=position;
   stripInfo=vec3(uv.x,20.,1.);
 #endif`,
    );
  // Three only defines USE_INSTANCING for vertex shaders. Without this line every
  // city lawn and square was painted as the pale verge of a country road.
  const city = shader.instancing || shader.defines?.CITY !== undefined ? "#define USE_INSTANCING\n" : "";
  shader.fragmentShader =
    `${city}uniform sampler2D grain;
 uniform float wet,seconds,rainfall;
 varying vec3 site; varying vec3 stripInfo;
` +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
 vec2 p=site.xz;
 vec4 fleck=texture2D(grain,p*.24)-.5;
 vec4 patchy=texture2D(grain,p*.027)-.5;
 float wear=texture2D(grain,p*.008).a-.5;
 float coat=0.;
 vec2 slope=vec2(0.);
 if(stripInfo.z>.5 && diffuseColor.b>diffuseColor.r){
   float lane=abs(stripInfo.x);
   float gutter=stripInfo.y*.5-lane;
   float track=abs(abs(lane-stripInfo.y*.25+.13*sin(.071*(p.x+p.y)))-1.38);
   float tire=1.-smoothstep(.12,.68,track);
   float edge=1.-smoothstep(.08,1.02,gutter+patchy.a*.34);
   float repairs=smoothstep(.09,.13,wear+.29*patchy.a);
   float puddle=smoothstep(.015,.14,patchy.a+.55*wear+.13*fleck.a+.105*edge-.045*tire);
   coat=wet*(.21+.78*puddle);
   diffuseColor.rgb=mix(vec3(.272,.266,.288),vec3(.345,.330,.322),edge);
   diffuseColor.rgb*=1.+fleck.b*.52+fleck.a*.25+patchy.a*.48+wear*.28
                      -tire*(.135+.14*patchy.a)-repairs*.106-.29*edge;
   // Asphalt seams and utility hardware are visual only. Fade the small
   // patterns before a pixel spans a whole grate.
   float detail=1.-smoothstep(.048,.23,max(fwidth(p.x),fwidth(p.y)));
   float run=p.x+p.y-stripInfo.x;
   vec2 tile=vec2(stripInfo.x,run);
   vec2 repair=abs(mod(tile+vec2(6.,13.),vec2(13.,37.))-vec2(3.,9.));
   float cut=max(repair.x-1.68,repair.y-2.34)+.09*patchy.a;
   float fill=1.-smoothstep(-.09,.05,cut);
   float seam=1.-smoothstep(.02,.092,abs(cut));
   float crack=abs(sin(.56*p.x+.3*p.y+patchy.a*1.35+wear*6.+fleck.a*.2));
   // Tar-sealed pothole ovals and intersection oil-stain darkening (visual only)
   vec2 pot=mod(tile+vec2(4.2,9.5),vec2(9.4,29.))-vec2(4.7,14.5);
   float potOval=length(vec2(pot.x*.9,pot.y*.55))+patchy.a*.45;
   float pothole=1.-smoothstep(.52,.78,potOval);
   float oilPool=1.-smoothstep(.4,2.8,length(mod(p+18.,105.)-52.5));
   diffuseColor.rgb*=1.-.18*fill-.34*detail*seam-.31*detail*repairs*(1.-smoothstep(.01,.054,crack))-.24*detail*pothole-.14*oilPool;
   #ifdef USE_INSTANCING
    float industrial=smoothstep(320.,600.,p.y);
    float wornSector=smoothstep(650.,1200.,abs(p.x))*0.55+industrial*0.65;
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.18,1.06,.92),industrial);
    diffuseColor.rgb*=1.-wornSector*.08*detail*pothole;
    vec2 man=vec2(stripInfo.x-2.7,mod(run+6.,57.)-23.);
    float r=length(man);
    float hatch=(1.-smoothstep(.55,.64,r))*detail;
    float grid=step(.56,fract(man.x*7.))*step(.56,fract(man.y*7.));
    float slots=step(.57,fract(run*6.));
    float drain=detail*(1.-smoothstep(.34,.44,abs(gutter-.56)))*(1.-smoothstep(.68,.78,abs(mod(run,29.)-8.)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.04+.045*grid+.08*step(.49,r)),hatch);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019+.109*slots),drain);
    coat=max(coat,.58*max(drain,hatch));
   #else
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.153,.097),.68*(1.-smoothstep(.08,1.84,gutter+.52*patchy.a)));
    diffuseColor.rgb*=vec3(1.14,1.09,1.);
   #endif
   diffuseColor.rgb*=1.-.36*wet-.29*coat;
   slope=(fleck.rg*.155+.032*patchy.rg)*(1.-.92*coat);
   if(rainfall>.02){
     vec2 cell=fract(p*1.42)-.5;
     float phase=fract(seconds*1.9+texture2D(grain,(floor(p*1.42)+.5)/256.).b);
     float ring=length(cell)-.43*phase;
     slope+=rainfall*coat*cell*.36*(1.-phase)*exp(-850.*ring*ring);
   }
 }
 #ifndef USE_INSTANCING
 else if(abs(stripInfo.x)>9.99){
    float verge=smoothstep(10.1,12.2,abs(stripInfo.x)+patchy.a+.45*fleck.a);
    vec3 gravel=mix(vec3(.400,.335,.270),vec3(.600,.520,.400),.42+wear+patchy.a);
    diffuseColor.rgb=mix(gravel,vec3(.215,.400,.110),verge*.95);
    diffuseColor.rgb*=1.+.72*fleck.b+.66*fleck.a+.39*patchy.a-.28*wet;
    slope=.14*fleck.rg;
 }
 #endif
 else if(site.y<.32){
   bool turf=diffuseColor.g>diffuseColor.r*1.18&&diffuseColor.b<diffuseColor.g*.84;
   diffuseColor.rgb*=1.+.26*fleck.b+.34*fleck.a+.34*patchy.a;
   if(turf){
     // Lawns: broad soft patches of clover and sunlit grass, mown a little unevenly.
     float broad=clamp(.5+1.5*wear+.55*patchy.a,0.,1.),mown=texture2D(grain,p*vec2(.31,.09)).a-.5;
     vec3 lawn=mix(vec3(.088,.275,.105),vec3(.265,.475,.120),smoothstep(.12,.70,broad));
     lawn=mix(lawn,vec3(.42,.57,.17),smoothstep(.62,1.,broad)*.7);
     diffuseColor.rgb=mix(diffuseColor.rgb,lawn*(1.+.34*mown+.2*fleck.a),.86);
   }
   else if(diffuseColor.r<.7) {
     vec2 joint=abs(fract(p*.5+.5)-.5);
     float line=min(joint.x,joint.y);
     float seam=(1.-smoothstep(.003,.011,line))*(1.-smoothstep(.01,.062,fwidth(line)));
     diffuseColor.rgb*=1.-.23*seam-.18*wet;
   }
   else diffuseColor.rgb*=.86-.21*wet+.16*fleck.b;
   slope=vec2(.07)*fleck.rg;
 }else if(site.y<15.){
   diffuseColor.rgb*=1.+.14*patchy.a+.16*fleck.b-.13*wet;
   diffuseColor.rgb*=.74+.26*smoothstep(.15,1.1,site.y);
 }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.095,coat);`,
      )
      // A road tells the finish pass that puddles may mirror here (see Print.tsx).
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n if(stripInfo.z>.5&&coat>.01)gl_FragColor.a=.92;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
 normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));`,
      );
  painterlyCompile(shader, 0.12);
}

export function masonry(shader: Shader) {
  shader.uniforms.grain = grain;
  shader.vertexShader =
    "varying vec3 courses;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
    courses=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`,
    );
  shader.fragmentShader =
    "uniform sampler2D grain; varying vec3 courses;\n" +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    vec2 st=vec2(courses.x+courses.z,courses.y+.34*courses.x);
    vec4 finish=texture2D(grain,st*.18)-.5;
    float burnt=step(diffuseColor.g*1.55,diffuseColor.r)*step(.09,diffuseColor.g);
    vec2 coursesUV=vec2((courses.x+courses.z)*2.1,courses.y*5.4);
    coursesUV.x+=.5*mod(floor(coursesUV.y),2.);
    vec2 joint=abs(fract(coursesUV)-.5);
    float mortar=smoothstep(.415,.48,max(joint.y,joint.x));
    float brick=texture2D(grain,(floor(coursesUV)+.5)/256.).b-.5;
    float detail=1.-smoothstep(.075,.58,max(fwidth(coursesUV.x),fwidth(coursesUV.y)));
    diffuseColor.rgb*=1.+.115*finish.b+.23*finish.a+burnt*detail*(.26*brick-.21*mortar);
    // Variegated oak for café furniture and display rails.
    if(distance(diffuseColor.rgb,vec3(.287,.082,.040))<.009){
      float fibre=texture2D(grain,st*vec2(.09,2.5)).a;
      diffuseColor.rgb*=.75+.46*fibre;
    }
    diffuseColor.rgb*=.72+.28*smoothstep(.12,1.26,courses.y);
    float wash=texture2D(grain,st*.041).a;
    diffuseColor.rgb*=.92+.16*wash;
    diffuseColor.rgb+=vec3(.045,.028,.012)*smoothstep(.4,.9,wash);
    float trim=step(diffuseColor.g*1.1,diffuseColor.b)*step(diffuseColor.r,.085);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    roughnessFactor=mix(.81,.34,trim);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
    metalnessFactor=trim*.36;`,
      );
  painterlyCompile(shader, 0.2);
}

export function terrainFinish(shader: Shader) {
  Object.assign(shader.uniforms, { grain, wet });
  shader.vertexShader =
    "varying vec3 groundPoint; varying float steepness; varying vec3 worldNormal;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n groundPoint=position; steepness=1.-abs(normal.y); worldNormal=normalize(normal);",
    );
  shader.fragmentShader =
    "uniform sampler2D grain;uniform float wet; varying vec3 groundPoint; varying float steepness; varying vec3 worldNormal;\n" +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    // Painted hills: soft light and dark meadows, blue-violet rock with warm lit
    // faces, moss on the ledges and drifts of small flowers.
    vec2 at = groundPoint.xz;
    vec2 bend = vec2(texture2D(grain, at * 0.0016).a, texture2D(grain, at * 0.0016 + 0.37).a) - 0.5;
    vec2 st = at + groundPoint.y * vec2(0.38, -0.44) + bend * 60.0;
    vec4 fine = texture2D(grain, st * 0.14) - 0.5;
    float macro = texture2D(grain, at * 0.0021 + bend * 0.2).a - 0.5;
    float clumps = texture2D(grain, st * 0.013).a - 0.5;
    float strokes = texture2D(grain, vec2(st.x * 0.21 + st.y * 0.05, st.y * 0.075 - st.x * 0.02)).a - 0.5;
    float near = 1.0 - smoothstep(0.05, 0.5, fwidth(st.x));
    float away = length(cameraPosition.xz - at);

    float grass = smoothstep(0.012, 0.085, diffuseColor.g - diffuseColor.r);
    float light = macro * 1.15 + clumps * 0.55;
    vec3 meadow = mix(vec3(0.082, 0.260, 0.108), vec3(0.235, 0.455, 0.115), smoothstep(-0.26, 0.14, light));
    meadow = mix(meadow, vec3(0.420, 0.585, 0.165), smoothstep(0.08, 0.36, light + 0.12 * strokes) * 0.8);
    meadow *= 1.0 + near * (0.42 * strokes + 0.16 * fine.b);
    // Flowers grow in drifts, not everywhere.
    float drift = smoothstep(0.10, 0.24, texture2D(grain, at * 0.0074 + 0.53).a - 0.5);
    vec4 speck = texture2D(grain, at * 0.31);
    float petal = step(0.86, speck.b) * drift * (1.0 - smoothstep(0.10, 0.42, fwidth(at.x)));
    vec3 bloom = mix(vec3(0.95, 0.90, 0.86), mix(vec3(0.93, 0.42, 0.60), vec3(0.98, 0.76, 0.22), step(0.5, speck.g)), step(0.4, speck.r));
    meadow = mix(meadow, bloom, petal * 0.85);
    meadow = mix(meadow, meadow * vec3(1.24, 1.02, 1.12), drift * 0.35);

    // Beyond the planted land the hills are painted as unbroken forest.
    float wild = smoothstep(2900.0, 3500.0, max(abs(at.x), abs(at.y)));
    float canopy = texture2D(grain, st * 0.028).a * 0.6 + texture2D(grain, st * 0.075).a * 0.4;
    vec3 forest = mix(vec3(0.042, 0.165, 0.128), vec3(0.165, 0.360, 0.130), smoothstep(0.36, 0.66, canopy + 0.25 * (worldNormal.y - 0.75)));
    meadow = mix(meadow, forest, wild * smoothstep(-0.22, 0.06, clumps + macro));

    // Rock: cool in shade, warm where it faces up, broken by large facets.
    // The high slopes stay green between the crags instead of turning to brown earth.
    float high = (1.0 - grass) * step(8.0, groundPoint.y);
    grass = max(grass, high * smoothstep(0.02, 0.20, worldNormal.y - 0.62 + 0.5 * clumps));
    float cliff = smoothstep(0.17, 0.42, steepness + 0.20 * macro + 0.14 * clumps);
    cliff = max(cliff, high * (1.0 - grass));
    float facet = texture2D(grain, vec2(at.x + at.y, groundPoint.y * 0.7) * 0.0125 + bend).a - 0.5;
    float crack = texture2D(grain, vec2(at.x - at.y, groundPoint.y * 0.45) * 0.034).a - 0.5;
    vec3 rockCol = mix(vec3(0.215, 0.250, 0.350), vec3(0.390, 0.390, 0.450), smoothstep(-0.20, 0.14, facet + 0.25 * crack));
    rockCol = mix(rockCol, vec3(0.620, 0.545, 0.490), smoothstep(0.10, 0.34, facet + 0.5 * macro + 0.35 * (worldNormal.y - 0.55)) * 0.8);
    rockCol *= 1.0 + 0.30 * crack;
    float moss = smoothstep(0.50, 0.74, worldNormal.y + 0.5 * clumps) * (1.0 - smoothstep(230.0, 380.0, groundPoint.y));

    // The gorge around the falls is always wet, so it is green with moss.
    float gorge = (1.0 - smoothstep(60.0, 150.0, length(at - vec2(-898.0, -2492.0)))) * step(40.0, groundPoint.y);
    moss = max(moss, gorge * smoothstep(-0.16, 0.10, clumps + 0.7 * crack));
    rockCol = mix(rockCol, rockCol * vec3(0.72, 0.82, 0.90), gorge * 0.7);
    rockCol = mix(rockCol, mix(vec3(0.085, 0.240, 0.085), vec3(0.260, 0.440, 0.110), smoothstep(-0.2, 0.3, fine.a + strokes)), moss * 0.86);

    float snow = smoothstep(400.0, 520.0, groundPoint.y + macro * 135.0 + clumps * 62.0 - steepness * 175.0);
    // Pale sand at the waterline.
    diffuseColor.rgb = mix(mix(diffuseColor.rgb * vec3(1.12, 1.14, 1.20), vec3(0.760, 0.640, 0.470) * (1.0 + 0.3 * fine.a), step(groundPoint.y, 64.0)), meadow, grass * 0.95);
    diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, cliff * 0.95);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.640, 0.720, 0.900), vec3(0.930, 0.935, 0.950), smoothstep(0.45, 0.8, worldNormal.y + 0.4 * facet)), snow * 0.92);
    diffuseColor.rgb *= 1.0 + 0.10 * macro - 0.18 * wet;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix)*vec3(facet+0.5*crack,0.,strokes*0.4+0.5*facet)*mix(0.05,0.36,cliff)*(1.0-0.6*smoothstep(500.0,1600.0,away)));`,
      );
  painterlyCompile(shader, 0.1);
}
