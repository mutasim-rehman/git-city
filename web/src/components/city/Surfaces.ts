import * as T from "three";
import { applyStylizedShader } from "@/lib/city/stylizedShader";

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
export const snowfall = { value: 0 }, clockHour = { value: 17.35 };
export const rotorWash={value:new T.Vector3()};
export const rainfall={value:0},windStrength={value:0},wet = { value: 0 },
  seconds = { value: 0 },
  daylight = { value: 1 };
export const sunVector = { value: new T.Vector3(1, 1, -1).normalize() };

type Shader = T.WebGLProgramParametersWithUniforms;
export function groundFinish(shader: Shader) {
  Object.assign(shader.uniforms, { grain, wet, seconds, rainfall, snowfall });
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
   // UV encodes the signed lateral offset plus 32 on unpaved ribbons.
   stripInfo=vec3(uv.x-32.*step(20.,uv.x),20.,1.-step(20.,uv.x));
 #endif`,
    );
  shader.fragmentShader =
    `uniform sampler2D grain;
 uniform float wet,seconds,rainfall,snowfall;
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
   diffuseColor.rgb=mix(vec3(.067,.077,.094),vec3(.138,.13,.117),edge);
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
   diffuseColor.rgb*=1.-.31*wet-.22*coat;
   // Ploughed lanes clear first. Snow banks up against the gutter.
   float slush=smoothstep(.21,.68,.51*edge+.37*patchy.a+.5*wear+.36-.46*tire);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.7,.754),snowfall*.88*slush);
   coat*=1.-snowfall*slush;
   slope=(fleck.rg*.155+.032*patchy.rg)*(1.-.92*coat);
   if(rainfall>.02){
     vec2 cell=fract(p*1.42)-.5;
     float phase=fract(seconds*1.9+texture2D(grain,(floor(p*1.42)+.5)/256.).b);
     float ring=length(cell)-.43*phase;
     slope+=rainfall*coat*cell*.36*(1.-phase)*exp(-850.*ring*ring);
   }
 }
 #ifndef USE_INSTANCING
 else if(stripInfo.z<.5 || abs(stripInfo.x)>9.99){
    float verge=smoothstep(10.1,12.2,abs(stripInfo.x)+patchy.a+.45*fleck.a);
    vec3 gravel=mix(vec3(.24,.186,.138),vec3(.42,.356,.245),.53+wear+patchy.a);
    diffuseColor.rgb=mix(gravel,vec3(.142,.167,.071),verge*.85);
    diffuseColor.rgb*=1.+.72*fleck.b+.66*fleck.a+.39*patchy.a-.28*wet;
    slope=.14*fleck.rg;
 }
 #endif
 else if(site.y<.32){
   bool turf=diffuseColor.g>diffuseColor.r*1.18;
   diffuseColor.rgb*=1.+.26*fleck.b+.34*fleck.a+.34*patchy.a;
   if(turf)diffuseColor.rgb*=vec3(.75,.96,1.08)+vec3(.62,.36,.18)*wear;
   else if(diffuseColor.r<.7) {
     vec2 joint=abs(fract(p*.5+.5)-.5);
     float line=min(joint.x,joint.y);
     float seam=(1.-smoothstep(.003,.011,line))*(1.-smoothstep(.01,.062,fwidth(line)));
     diffuseColor.rgb*=1.-.23*seam-.18*wet;
     coat=wet*.58*smoothstep(-.18,.14,patchy.a+wear*.6);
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
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
 normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*0.55);`,
      );
  applyStylizedShader(shader, {
    rampStrength: 0.72,
    shadowTintStrength: 0.62,
    rimStrength: 0.14,
    brushStrength: 0.15,
    brushScale: 0.12,
    specStyle: 0.55,
  });
}

export function masonry(shader: Shader) {
  Object.assign(shader.uniforms, { grain, wet });
  shader.vertexShader =
    "varying vec3 courses;\n" +
    shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
    courses=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;`,
    );
  shader.fragmentShader =
    "uniform sampler2D grain; uniform float wet; varying vec3 courses;\n" +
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
    float foot=1.-smoothstep(.12,1.26,courses.y);
    float moisture=wet*clamp(.46+.82*finish.a+.42*foot,.06,1.);
    diffuseColor.rgb*=(1.-.28*foot)*(1.-.27*moisture);
    float trim=step(diffuseColor.g*1.1,diffuseColor.b)*step(diffuseColor.r,.085);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    roughnessFactor=mix(.81,.34,trim)*(1.-.43*moisture);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
    metalnessFactor=trim*.22;`,
      );
  applyStylizedShader(shader, {
    rampStrength: 0.82,
    shadowTintStrength: 0.62,
    rimStrength: 0.24,
    brushStrength: 0.18,
    brushScale: 0.19,
    specStyle: 0.7,
  });
}

export function terrainFinish(shader: Shader) {
  Object.assign(shader.uniforms, { grain, wet, snowfall });
  shader.vertexShader =
    "varying vec3 groundPoint; varying float steepness; varying vec3 worldNormal;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n groundPoint=position; steepness=1.-abs(normal.y); worldNormal=normalize(normal);",
    );
  shader.fragmentShader =
    "uniform sampler2D grain;uniform float wet,snowfall; varying vec3 groundPoint; varying float steepness; varying vec3 worldNormal;\n" +
    shader.fragmentShader
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
    // The alpha channel carries continuous landforms. RG holds uncorrelated
    // micro-normals and would scramble the slope by many metres per texel.
    vec2 field=groundPoint.xz*.0011;
    vec2 wWarp=vec2(texture2D(grain,field).a,texture2D(grain,field.yx+.41).a)-.5;
    vec2 st = groundPoint.xz + groundPoint.y * vec2(0.38, -0.44) + wWarp * 27.0;
    vec4 fine = texture2D(grain, st * 0.14) - 0.5;
    float clumps = texture2D(grain, st * 0.019).a - 0.5;
    float macro = texture2D(grain, groundPoint.xz * 0.0038 + wWarp * 0.45).a - 0.5;
    float micro = texture2D(grain, (groundPoint.xz + vec2(groundPoint.y * 0.72, -groundPoint.y * 0.51)) * 0.048).b - 0.5;

    // Slope-based geological cliff exposure & scree transitions
    float cliff = smoothstep(0.14, 0.48, steepness + 0.24 * macro + 0.15 * clumps);
    float scree = smoothstep(0.08, 0.28, steepness) * (1.0 - cliff) * smoothstep(-0.15, 0.35, macro + clumps);

    // Stylized Ghibli / Firewatch hillside palette (warm sunlit meadows, terraced ochre limestone, slate-indigo shadows)
    float fracture = smoothstep(0.18, 0.62, abs(micro * 1.3 + clumps * 0.65));
    vec3 shaleDark = vec3(0.19, 0.23, 0.29);
    vec3 limestoneWarm = vec3(0.49, 0.42, 0.34);
    vec3 graniteMid = vec3(0.32, 0.34, 0.36);
    vec3 rockCol = mix(shaleDark, graniteMid, smoothstep(-0.28, 0.32, macro + 0.5 * clumps));
    rockCol = mix(rockCol, limestoneWarm, smoothstep(0.08, 0.52, worldNormal.y * 0.65 + 0.42 * fracture + 0.35 * macro));
    // Soft stepped geological rock strata (painterly Firewatch ledges)
    vec2 bedding=vec2(dot(st,vec2(.88,.47))*.003,
       (groundPoint.y+.18*st.x-.32*st.y+18.*wWarp.x+2.4*clumps)*.021);
    float bed=smoothstep(0.24,0.74,texture2D(grain,bedding).a);
    rockCol *= (.82 + .24*fracture)*(.78+.48*bed);
    rockCol *= mix(vec3(.84,.92,1.06),vec3(1.14,1.03,.88),bed);

    // Damp darkened gorge rock surrounding the waterfall plunge pool & cliff chute
    float gorgeDist = length(groundPoint.xz - vec2(-898.0, -2492.0));
    float dampGorge = (1.0 - smoothstep(32.0, 128.0, gorgeDist)) * smoothstep(42.0, 165.0, groundPoint.y + 30.0);
    rockCol = mix(rockCol, rockCol * vec3(0.48, 0.58, 0.62), dampGorge * 0.72);

    // Alpine snowline clinging naturally to gentler high-elevation ledges & ridges
    float snow = smoothstep(410.0, 540.0, groundPoint.y + macro * 135.0 + clumps * 62.0 - steepness * 175.0);
    snow=max(snow,snowfall*smoothstep(.21,.79,.69+clumps+macro-steepness*2.1));

    // Painterly Ghibli sunlit meadow patches & warm ochre earth trails
    float grass = smoothstep(0.012, 0.085, diffuseColor.g - diffuseColor.r);
    float lushSun = smoothstep(-0.12, 0.32, clumps + 0.55 * macro);
    vec3 meadowSun = vec3(0.51, 0.68, 0.34);
    vec3 meadowDeep = vec3(0.24, 0.47, 0.36);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(meadowDeep, meadowSun, lushSun), grass * 0.62);
    float earth = grass * smoothstep(0.18, 0.44, clumps + 0.42 * macro);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.54, 0.41, 0.28), earth * 0.42);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.39, 0.32), scree * 0.52);
    diffuseColor.rgb = mix(diffuseColor.rgb, rockCol, cliff * 0.90);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.89, 0.93), snow * 0.88);
    diffuseColor.rgb *= 1.0 + 0.24 * macro + 0.22 * clumps - 0.16 * wet;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
    roughnessFactor=mix(0.92,0.52,wet*cliff);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
    normal=normalize(normal+mat3(viewMatrix)*vec3(fine.x+micro*0.25,0.,fine.y-micro*0.2)*mix(0.05,0.14,cliff));`,
      );
  applyStylizedShader(shader, {
    rampStrength: 0.84,
    shadowTintStrength: 0.68,
    rimStrength: 0.18,
    brushStrength: 0.18,
    brushScale: 0.06,
    specStyle: 0.78,
  });
}
