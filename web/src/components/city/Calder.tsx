"use client";
import {passEdges,passPoint} from "@/lib/city/passEdges";
import {wet,groundFinish,grain,sunVector,daylight,terrainFinish} from "./Surfaces"
import {Planting,type Plant} from "./Planting"
import {ground as surfaceHeight,ridgeSites} from "@/game/airspace";
import { useMemo, useRef, useLayoutEffect, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";
import {
  lake,
  hash,
  land,
  nearestPass,
  pass,
  surface,
  urban,
} from "@/lib/city/relief";
const { abs, sin, cos, min, max, hypot } = Math;
type Grove = Record<"trunk" | "grass" | "pine" | "crown" | "stone" | "wood" | "roof", Plant[]>;
function grove(): Grove {
  return { trunk:[],grass:[],pine: [], crown: [], stone: [], wood: [], roof: [] };
}
// Fracture a shared outcrop along bedding planes. The broad foot is
// embedded below grade so adjacent fragments meet the same slope.
function outcrop(detail:number){
 const g=new T.IcosahedronGeometry(.55,detail);
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   const scar=.89+.16*Math.sin(x*17+z*7+y*11);
   const shelf=Math.min(y,.28+x*.24-z*.21, .38-x*.26);
   pos.setXYZ(i,x*scar+y*.27,shelf*1.24,z*(1-y*.47)*scar);
 }
 g.computeVertexNormals();return g;
}
const ledge=outcrop(1),distantLedge=outcrop(0);
function Nursery({ items, kind }: { items: Plant[]; kind: keyof Grove }) {
  const ref = useRef<T.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = ref.current!,
      o = new T.Object3D(),
      c = new T.Color();
    items.forEach(([x, y, z, w, h, d, col, r = 0], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, r, 0);
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set(col));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  useFrame(({camera})=>{
    if(kind!=="stone")return;
    const mesh=ref.current!,bounds=mesh.boundingSphere;
    if(!bounds)return;
    const distance=bounds.distanceToPoint(camera.position);
    mesh.geometry=distance<180?ledge:distantLedge;
    mesh.castShadow=distance<170;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, items.length]}
      castShadow
      receiveShadow
    >
      {kind === "wood" ? (
        <boxGeometry />
      ) : kind==="roof"?(
        <coneGeometry args={[.5,1,4]}/>
      ):(
        <primitive object={ledge} attach="geometry"/>
      )}
      <meshStandardMaterial roughness={.88} flatShading={kind!=="stone"}/>
    </instancedMesh>
  );
}
function Forest({ g }: { g: Grove }) {
  return (
    <>
      {(Object.keys(g) as (keyof Grove)[]).map((k) =>
        !g[k].length?null:k==="pine"||k==="crown"||k==="trunk"||k==="grass"?
          <Planting key={k} rows={g[k]} kind={k}/>:<Nursery key={k} items={g[k]} kind={k}/>,
      )}
    </>
  );
}
// Each patch has a fixed topology. Edge coordinates coincide across all resolutions.
function patch(X: number, Z: number) {
  const step = (a: number) =>
    a >= -4 && a < 4 ? 12 : a >= -6 && a < 6 ? 36 : 96;
  const dx = step(X),
    dz = step(Z + 1),
    width = 576 / dx + 1,
    height = 576 / dz + 1;
  const n = width * height,
    p = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    depth = new Float32Array(n),
    water = new Float32Array(n * 3),
    tri: number[] = [],
    wet: number[] = [];
  const g = grove(),
    color = new T.Color();
  const quad = (a: number, b: number, c: number) => {
    tri.push(a, b, c);
    if (max(depth[a], depth[b], depth[c]) > -0.4) wet.push(a, b, c);
  };
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = X * 576 + i * dx,
        z = Z * 576 + j * dz,
        k = j * width + i,
        y = land(x, z),
        level = surface(x, z);
      p.set([x, y, z], 3 * k);
      water.set([x, level, z], 3 * k);
      depth[k] = level - y;
      if (i && j) {
        quad(k - width - 1, k - 1, k);
        quad(k - width - 1, k, k - width);
      }
    }
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const k = j * width + i;
      let x = p[k * 3],
        y = p[k * 3 + 1],
        z = p[k * 3 + 2];
      const r = hash(x, z),
        s = hash(z + 41, x),
        u = -depth[k];
      const sx = (p[3 * (i ? k - 1 : k + 1) + 1] - y) / dx,
        sz = (p[3 * (j ? k - width : k + width) + 1] - y) / dz,
        slope = hypot(sx, sz);
      const moisture =
        sin(x * 0.019 + sin(z * 0.025)) +
        cos(z * 0.013 - x * 0.007) +
        sin((x + z) * 0.044) * 0.52;
      const exposure=slope+.14*Math.max(0,-sx)+.06*Math.sin(.03*x+.016*z);
      const rock = exposure > .68 || y > 312+moisture*44;
      color.set(
        y > 515 + moisture * 51 && slope < 1.9
          ? "#f3f3ed"
          : rock
            ? slope > 1
              ? "#6c6873"
              : "#959096"
            : u < 5 + r * 2
              ? "#ecc991"
              : y > 235
                ? "#849459"
                : moisture > 0.35
                  ? "#497b49"
                  : moisture < -0.6
                    ? "#9cb95c"
                    : "#719e50",
      );
      // Horizon occlusion from the two adjacent slopes.
      color.multiplyScalar((.78+.24*r)*max(.44,.86-.16*max(0,sx)-.14*max(0,sz)));
      color.toArray(colors, 3 * k);
      if (
        !i ||
        !j ||
        dx > 36 ||
        dz > 36 ||
        u < 0.6 ||
        urban(x, z) < 15 ||
        y > 430
      )
        continue;
      const jx = (hash(x + 84, z) - 0.5) * dx * 0.88,
        jz = (hash(x, z + 17) - 0.5) * dz * 0.88;
      x += jx;
      z += jz;
      // Use the same two triangles as vehicle ground contact. Linear
      // extrapolation left tufts and rocks suspended on steep slopes.
      y = surfaceHeight(x,z);
      if (y < surface(x, z) + 0.4 || ridgeSites.some(([a,b])=>Math.hypot(a-x,b-z)<24)) continue;
      const road = nearestPass(x, z);
      if (
        road.distance < 16 ||
        (abs(z) < 19 && abs(x) < 800) ||
        (abs(abs(z) - 840) < 19 && abs(x) < 800)
      )
        continue;
      if (rock || u < 4) {
        if(u<4 && slope<.58 && r>.36){
          for(let n=0;n<7;n++){
            const a=x+Math.cos(n*2.4)*n*.47,b=z+Math.sin(n*2.4)*n*.47;
            const h=surfaceHeight(a,b);
            if(h>surface(a,b)-.12)g.grass.push([a,h-.08,b,1.85,1.5+s*2,1.88,n%2?"#84834c":"#637847"]);
          }
        }
        // Concentrate talus below exposed beds. A thin coast band uses
        // smaller stones than the aligned masses along the mountainside.
        const bed=Math.sin(x*.035+z*.016+moisture*.72+y*.047);
        const outcrop=u<4?s>.54:bed>.49&&s>.52&&slope>.32;
        // Keep the widest part of the outcrop clear of the shoulder.
        const scale=min(u<4?.7:1.08+.48*r, (road.distance-13)/12);
        if (outcrop)
          g.stone.push([
            x,
            y-scale*min(2,slope*1.8),
            z,
            (5+12*r)*scale,
            (4+6*s)*scale,
            (7+5*r)*scale,
            u < 4 ? "#948177" : "#717179",
            .7+.64*moisture,
          ]);
        if(outcrop&&(road.distance<105||u<4))for(let n=1;n<5;n++){
          const a=x+Math.sin(n*9)*n*2,b=z+Math.cos(n*9)*n*2;
          if(nearestPass(a,b).distance<15)continue;
          const h=surfaceHeight(a,b);
          g.stone.push([a,h-.34/n,b,6/n,4/n,7/n,n%2?"#877969":"#605951",.7+r]);
        }
        continue;
      }
      const near = road.distance < 90;
      if (lake(x, z) < 570 && z < -1600 && road.distance < 110 && x > -800)
        continue;
      if (near && y < 45 && abs(road.distance - 39) < 15) continue;
      if (
        road.distance > 36 &&
        urban(x, z) < 174 &&
        hash(Math.round(x), Math.round(z)) < 0.064 &&
        slope < 0.19 &&
        u > 9
      ) {
        g.wood.push([
          x,
          y + 1,
          z,
          15,
          11,
          12,
          r > 0.45 ? "#dcad74" : "#edddbc",
        ]);
        g.roof.push([
          x,
          y + 10,
          z,
          25,
          8,
          22,
          s > 0.45 ? "#534955" : "#a44d39",
          Math.PI / 4,
        ]);
        continue;
      }

      if (
        r >
        .42 - .36*exposure + .16*Math.cos(x*.015+sin(z*.013)*3) +
          moisture * .23 +
          0.21 * sin(x * 0.007 + z * 0.006) +
          (u < 12 ? 0.12 : 0)
      ) {
        if (near) {
          for(let j=0;j<5;j++){
            const a=j*2.4+r*13;
            const gx=x+j*.48*cos(a),gz=z+j*.45*sin(a);
            g.grass.push([gx,surfaceHeight(gx,gz)-.18,gz,1.8,1.12+s,1.67,j%2?"#b9b65e":"#6e9641"]);
          }
          for (let b = 0; b < 5; b++)
            g.crown.push([
              x + b * 0.35,
              surfaceHeight(x+b*.35,z+.7*sin(b))+.26,
              z + 0.7 * sin(b),
              0.64,
              0.9 + s,
              0.7,
              b === 3 ? "#ffb853" : b === 2 ? "#fff3d3" : "#73953d",
            ]);
        }
        continue;
      }
      const H = (10+s*17+(near?0:4))*(1-.34*min(1,slope)),
        pine = y > 107+29*moisture || s < .44+exposure*.41;
      if(near||lake(x,z)<500){
        for(let n=1;n<6;n++){
          const a=x+n*1.18*cos(n*2.4+s*5),b=z+n*1.18*sin(n*2.4+s*5);
          const h=surfaceHeight(a,b);
          if(h<surface(a,b)||nearestPass(a,b).distance<14)continue;
          if(n%2)g.grass.push([a,h-.12,b,2.6,1.34,2.4,"#7c962f"]);
          else g.crown.push([a,h+.44,b,2.1,1.31,1.84,n===2?"#496d38":"#829a43"]);
        }
      }
      g.trunk.push([x,y+H*.218-1,z,1.38,H*.54+3,1.38,"#563e36"]);
      if (pine) {
        g.pine.push([
          x,
          y + H * 0.46,
          z,
          H * 0.51,
          H * .69,
          H * 0.5,
          s > 0.62 ? "#17473d" : "#225843",
          s * 6,
        ]);
        if (near)
          g.pine.push([
            x,
            y + H * 0.62,
            z,
            H * 0.43,
            H * 0.59,
            H * 0.43,
            s > 0.62 ? "#1c5643" : "#316c4c",
            s * 5,
          ]);
        if (dx === 12 && dz === 12)
          g.pine.push([
            x,
            y + H * 0.79,
            z,
            H * 0.31,
            H * 0.54,
            H * 0.31,
            s > 0.62 ? "#246849" : "#387e51",
            s * 4,
          ]);
      } else {
        g.crown.push(
          [
            x,
            y + H * 0.54,
            z,
            H * .69,
            H * 0.73,
            H * 0.69,
            s > 0.91 ? "#db873d" : "#488346",
            s * 6,
          ],
          [
            x + 3,
            y + H * 0.65,
            z - 2,
            H * 0.46,
            H * 0.55,
            H * 0.56,
            s > 0.91 ? "#ffc760" : "#80a644",
          ],
        );
      }
    }
  const mesh = (verts: Float32Array, index: number[]) => {
    const b = new T.BufferGeometry();
    b.setAttribute("position", new T.BufferAttribute(verts, 3));
    b.setIndex(index);
    b.computeBoundingSphere();
    return b;
  };
  const soil = mesh(p, tri);
  soil.setAttribute("color", new T.BufferAttribute(colors, 3));
  soil.computeVertexNormals();
  const sea = wet.length ? mesh(water, wet) : null;
  sea?.setAttribute("depthM", new T.BufferAttribute(depth, 1));
  return { soil, sea, g };
}
const vertex = `attribute float depthM;varying float d;varying vec3 world;uniform float t;
void main(){world=position;d=depthM;world.y+=smoothstep(.0,5.,d)*(.21*sin(position.x*.08+t)+.12*sin(position.z*.17-t*1.6));gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`;
const fragment = `varying vec3 world;varying float d;uniform float t,dark;uniform sampler2D heights,grain; uniform vec3 sunVector; uniform float wet;uniform vec3 veil;uniform vec2 visibility;
void main(){
 vec3 V=normalize(cameraPosition-world);float dist=distance(cameraPosition,world);
 vec2 q=world.xz;
 float chop=sin(q.x*.39+sin(q.y*.18)+t*1.55)+.55*cos(q.y*.61+t*1.72+sin(q.x*.29));
 float wave=.45*sin(q.x*.082+q.y*.155+t)+.31*sin(q.y*.23+sin(q.x*.1)-t)+chop*(1.-smoothstep(80.,600.,dist))*.43;
 float depth=d+wave*.57;
 vec3 base=mix(vec3(.39,.83,.62),vec3(.025,.42,.46),smoothstep(0.,9.,depth));
 base=mix(base,world.y>0.?vec3(.016,.22,.33):vec3(.009,.115,.255),smoothstep(8.,58.,depth));
 // March the reflected ray against a coarse elevation and rooftop atlas.
 vec2 ripple=texture2D(grain,q*.037+vec2(t*.008,.0)).rg-.5;
 ripple+=texture2D(grain,q*.021+vec2(.0,t*.005)).gr-.5;
 vec3 N=normalize(vec3(.036*wave,1.,.017*chop)+vec3(ripple.x,0.,ripple.y)*(.037+.095*wet));
 float fresnel=pow(1.-clamp(dot(V,N),0.,1.),4.);
 vec3 ray=reflect(-V,N);
 vec3 reflected=mix(vec3(.43,.64,.81),vec3(.095,.28,.5),smoothstep(0.,.62,ray.y));
 reflected=mix(reflected,vec3(.39,.46,.52),wet*.76);
 for(int i=1;i<=12;i++){
 float f=float(i);vec3 p=world+ray*(12.+f*f*9.);
 float h=texture2D(heights,p.xz/8192.+.5).r*1024.-128.;
 if(h>p.y+2.){reflected=mix(vec3(.028,.108,.125),vec3(.29,.34,.44),smoothstep(50.,440.,h));break;}
 }
 vec3 col=mix(base,reflected,.14+fresnel*.69)+wave*.017;
 float glint=pow(max(0.,dot(ray,sunVector)),160.);
 col+=vec3(1.,.61,.24)*glint*(.42+smoothstep(.27,.8,wave));
 float edge=1.-smoothstep(.06,1.24,depth+1.3*ripple.x);
 col+=vec3(.73,.91,1.)*wet*.16*abs(ripple.x);
 float lace=1.-smoothstep(.08,.39,abs(depth-2.1+.55*sin(q.y*.3+t)));
 col=mix(col,vec3(.9,1.,.94),clamp(edge+.69*lace,0.,1.));
 col=mix(col,col*vec3(.1,.17,.32)+vec3(.09,.17,.31)*glint,dark);
 col=mix(col,veil,smoothstep(visibility.x,visibility.y,1./gl_FragCoord.w));
 gl_FragColor=vec4(col,min(1.,mix(.52,1.,smoothstep(.0,6.,d))+.45*edge));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function highway() {
  const {barriers,pieces}=passEdges();
  const p: number[] = [], uv:number[]=[],
    rgb: number[] = [],
    idx: number[] = [],
    g = grove();
  const point=passPoint;
  g.wood.push(...pieces);
  function strip(i: number, l: number, r: number, h: number, color: string) {
    const n = p.length / 3,
      c = new T.Color(color);
    for (const j of [i, i + 1])
      for (const u of [l, r]) {
        p.push(...point(j, u, h));uv.push(u,j);
        rgb.push(c.r, c.g, c.b);
      }
    idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
  for (let i = 0; i < pass.length - 1; i++) {
    strip(i, -12, 12, 0.02, "#ba9874");
    strip(i, -10, 10, 0.08, "#394053");
    const bridge = lake(pass[i].x, pass[i].z) < 464;
    if (bridge) {
      strip(i, -11, 11, -1, "#674735");
      if (i % 2 === 0) g.wood.push([...point(i, 0, -20), 14, 40, 4, "#8a8075"]);
    }
    for (const sign of [-1, 1]) {
      if (bridge) {
        strip(i, sign * 10.3, sign * 10.72, 1.62, "#bf5c37");
        for (let j = 0; j < 4; j++) {
          const a = point(i, sign * 10.5, 0.28),
            b = point(i + 1, sign * 10.5, 0.28);
          g.wood.push([
            a[0] + ((b[0] - a[0]) * j) / 4,
            a[1] + ((b[1] - a[1]) * j) / 4,
            a[2] + ((b[2] - a[2]) * j) / 4,
            0.41,
            2.8,
            0.41,
            "#9b4534",
          ]);
        }
      }
      strip(i, sign * 9.1, sign * 9.36, 0.12, "#fff2c8");
      strip(i, sign * 0.12, sign * 0.29, 0.13, "#ffbe53");
      g.wood.push(
        [...point(i, sign * 10.4, 0.61), 0.35, 1.64, 0.35, "#eee0c6"],
        [...point(i, sign * 10.4, 1.24), 0.41, 0.37, 0.41, "#e2582d"],
      );
      if(!bridge&&pass[i].y>10&&pass[i].y<54){
        const [u,,v]=point(i,sign*(20+hash(i,sign)*6),0)
        const ground=land(u,v)
        if(ground>0&&sign>0&&i%2===0){
          g.wood.push([u,ground+3,v,1.25,10,1.21,"#583333"])
          for(let b=0;b<7;b++){
            const a=b*2.4
            g.crown.push([u+Math.cos(a)*3.6,ground+7+hash(i,b)*4,v+Math.sin(a)*3,6.8,5,6.3,["#ae4960","#fcad96","#e37784","#ffd0ad"][(b+i)%4]])
          }
        }
      }
      if(!bridge&&pass[i].y<210){
        const [x,,z]=point(i,sign*15,0),[X,,Z]=point(i+1,sign*15,0);
        const angle=Math.atan2(X-x,Z-z);
        if(hash(i,sign)>.49&&pass[i].y<65){
         const len=Math.hypot(X-x,Z-z);
         for(const u of [.15,.85]){
          const a=x+(X-x)*u,b=z+(Z-z)*u;
          g.wood.push([a,land(a,b)+.92,b,.35,2.7,.35,"#634238"]);
         }
         for(const h of [.76,1.62])g.wood.push([(x+X)/2,(land(x,z)+land(X,Z))/2+h,(z+Z)/2,.24,.28,len*.97,"#956741",angle]);
        }
        // Mixed banks of wild grass, low juniper and flowering patches.
        const lush=hash(i+121,sign), centre=hash(i,sign+8);
        const alpine=pass[i].y>122;
        for(let j=0;j<5+lush*13;j++){
          const u=centre+(hash(i,j)-.5)*.82, f=hash(j+9,i);
          const drift=sign*(f*7-1.9);
          const a=x+u*(X-x)+cos(angle)*drift,b=z+u*(Z-z)-sin(angle)*drift;
          const y=surfaceHeight(a,b);
          if(y<surface(a,b)||nearestPass(a,b).distance<12.8)continue;
          g.grass.push([a,y-.1,b,1.8+f,.92+lush,2.1,alpine?"#a19b54":j%2?"#b5ad55":"#658038"]);
          if(lush<.31||j%3===1)continue;
          g.crown.push([a,y+.15,b,1+f*2,.58+f,1.8,alpine?"#596339":j%2?"#83a344":"#597932"]);
          if(lush>.6&&j%3===0&&!alpine)g.crown.push([a,y+.51+f*.5,b,.54,.46,.53,j%2?"#ffc257":"#fff3dc"]);
        }
      }
      if ((i+(sign>0?2:0)) % 4 === 0 && pass[i].y < 40) {
        const [x, , z] = point(i, sign * (36+hash(i,sign)*15), 0),
          y = surfaceHeight(x, z);
        if (y < 0 || abs(y - pass[i].y) > 7) continue;
        g.wood.push(
          [x, y + 2, z, 22, 14, 16, i % 3 ? "#ac6243" : "#ffdda3"],
          [x + 6, y + 12, z, 2, 9, 2, "#75443c"],
        );
        for(const side of [-1,1]){
          g.wood.push([x+side*10.6,y+4,z,1,10,16.45,"#593e39"],[x+side*11.4,y+1.25,z,.9,3.4,16.1,"#825137"],
           [x+side*11.6,y+2.96,z,.8,.36,16.8,"#efce91"],[x,y+1,z+side*8.12,22.4,2.4,.45,"#67544d"]);
          for(const j of [-1,1]){
           g.wood.push([x+j*6,y+1.98,z+side*8.64,5,.5,1.12,"#633f30"],
           [x+j*6,y+6.1,z+side*8.54,5.4,.38,1,"#f9d69c"],
           [x+j*11.57,y+5,z+side*4,.22,.25,4.7,"#563632"],[x+j*11.57,y+5,z+side*4,.22,3.8,.24,"#563632"],[x+j*11.45,y+6.95,z+side*4,.83,.27,5.3,"#f0d59e"]);
           for(const k of [-1,1])g.wood.push([x+j*6+k*2.33,y+4,z+side*8.58,.68,3.9,.4,"#29534b"]);
          }
          for(let j=-3;j<=3;j++)g.crown.push([x+j*3.5,y+.78,z+side*12,3,2+hash(i,j)*2,3,j%2?"#597d39":"#42633e"]);
        }
        g.wood.push([x+6,y+16.6,z,2.6,.77,2.6,"#423b3c"]);
        const height=7+5*hash(i+51,sign);
        const tile=i%3?"#374758":"#8b4937";
        g.wood.push([x,y+9.23,z,25,.54,19.5,tile]);
        g.roof.push([x, y + 9.4+height*.5, z, 35, height, 27, tile, Math.PI / 4]);
        // Bracketed gallery and shuttered windows on the road side.
        const face=Math.sign(x-pass[i].x)||1;
        const front=x-face*11.85;
        g.wood.push([front,y+7.64,z,3,.36,17.5,tile],[front,y+7.29,z,.42,.44,17.5,"#633f30"]);
        for(const j of [-1,1]){
          for(const k of [-1,1])g.wood.push([front,y+4.9,z+4*j+2.42*k,.44,3.72,.96,"#33655b"]);
          for(const u of [1.52,6.6]){
            g.wood.push([front-face,y+3.59,z+j*u,.38,7.5,.38,"#62423a"],[front-face,y+6.73,z+j*u,.68,.59,.68,"#e5b874"]);
          }
        }
        for(const side of [-1,1]){
          g.wood.push([x,y+8.9,z+side*8.4,24,.65,.65,"#ffe6bf"],[x+side*11.4,y+8.9,z,.65,.65,17,"#ffe6bf"],
            [x,y+3,z+side*8.1,3.4,6.6,.48,"#254a49"],[x,y+.38,z+side*9,6,.75,2.8,"#817567"],
            [x,y+6.5,z+side*9.1,7,.55,3.3,"#405357"]);
          for(const k of [-1,1]){
            g.wood.push([x+k*6,y+4,z+side*8.14,4,3.8,.33,"#ffcf80"],
             [x+k*6,y+4,z+side*8.4,.25,4,.23,"#72462f"],[x+k*6,y+4,z+side*8.4,4,.23,.23,"#72462f"],
             [x+k*2.75,y+3,z+side*10,.34,6.1,.34,"#efd2a9"]);
          }
        }
        for (const j of [-1, 1])
          for (const k of [-1, 1])
            g.wood.push([x + j * 11.34, y + 5, z + k * 4, 0.38, 3.5, 4, "#ffd47b"]);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Basalt shelves around the twin falls and a fire lookout on the summit.
  for (let j = -9; j <= 9; j++) {
    const x = -898 + j * 16,
      z = -2530 + 23 * cos(j * 0.43);
    const h = 90 + 42 * cos(j * 0.27) + hash(j, 2) * 7;
    g.wood.push([
      x,
      44,
      z - 26,
      24,
      h * 2 - 88,
      86,
      j % 2 ? "#635e64" : "#706972",
      0.06 * sin(j),
    ]);
    g.wood.push([x, h, z - 26, 24, 5, 86, "#73944d", 0.06 * sin(j)]);
    if (Math.abs(j) > 1 && h > 70)
      g.stone.push([x, 56, z + 12, 29, (h - 56) * 1.55, 27, "#67616b", j]);
    for (let a = 0; a < 3; a++)
      g.stone.push([
        x,
        54,
        z + 20 + a * 8,
        24,
        21 + hash(j, a) * 31,
        24,
        "#74757a",
        a,
      ]);
  }
  // Lookout bell tower on Juniper Rise, visible from the first bend.
  const hill=pass.findIndex(m=>m.y>=32)
  if(hill>0){
    const [x,,z]=point(hill,-78,0),y=land(x,z)
    g.wood.push([x,y+2,z,32,10,32,"#827362"])
    for(let j=0;j<4;j++){
      const h=y+7+j*8,w=23-j*3
      g.wood.push([x,h+3,z,w,6,w,"#9d3829"],[x,h+5,z,w+.6,1,w+.6,"#ffd795"])
      for(const side of [-1,1])for(let k=-2;k<=2;k++){
        g.wood.push([x+side*w/2,h+3,z+k*w/5,.7,6,.68,"#412c36"],[x+k*w/5,h+3,z+side*w/2,.68,6,.7,"#412c36"])
      }
      g.roof.push([x,h+8,z,w*1.96,6,w*1.96,"#264454",Math.PI/4])
    }
    g.wood.push([x,y+43,z,.85,10,.85,"#d89739"])
  }
  const summit = pass.reduce((a, b) => (a.y > b.y ? a : b));
  const x = summit.x,
    z = summit.z - 33,
    y = land(x, z);
  for (const dx of [-6, 6])
    for (const dz of [-6, 6])
      g.wood.push([x + dx, y + 11, z + dz, 1.8, 37, 1.8, "#653933"]);
  g.wood.push(
    [x, y + 28, z, 24, 2, 24, "#804738"],
    [x, y + 34, z, 18, 10, 18, "#d16a35"],
    [x, y + 35, z, 18.3, 5, 18.3, "#ffe290"],
  );
  // Mullions in the lantern, gallery railing and underfloor cross-beams.
  for (const side of [-1,1]) {
    for (const h of [9,19,26])
      g.wood.push([x+6*side,y+h,z,1,1.4,13,"#543831"], [x,y+h,z+6*side,13,1.4,1,"#543831"]);
    g.wood.push([x+11.6*side,y+31,z,.46,.5,23.4,"#653933"], [x,y+31,z+11.6*side,23.4,.5,.46,"#653933"]);
    for(let k=-3;k<=3;k++) {
      g.wood.push([x+9.2*side,y+35,z+k*3,.43,5.4,.54,"#543831"], [x+k*3,y+35,z+9.2*side,.54,5.4,.43,"#543831"],
        [x+11.6*side,y+30,z+k*3.8,.34,2,.34,"#804738"],[x+k*3.8,y+30,z+11.6*side,.34,2,.34,"#804738"]);
    }
  }
  g.roof.push([x, y + 44, z, 34, 11, 34, "#30475b", Math.PI / 4]);
  return { geo, g, barriers };
}
function atlas(
  plots: {
    x: number;
    z: number;
    height: number;
    width: number;
    depth: number;
  }[],
) {
  const a = new Uint8Array(512 * 512);
  for (let i = 0; i < a.length; i++)
    a[i] = min(
      255,
      (128 + land(((i % 512) - 256) * 16, (Math.floor(i / 512) - 256) * 16)) /
        4,
    );
  for (const b of plots)
    for (let i = -b.width / 2; i < b.width / 2; i += 12)
      for (let j = -b.depth / 2; j < b.depth / 2; j += 12)
        a[
          Math.round((b.z + j) / 16 + 256) * 512 +
            Math.round((b.x + i) / 16 + 256)
        ] = (128 + b.height) / 4;
  const t = new T.DataTexture(a, 512, 512, T.RedFormat);
  t.needsUpdate = true;
  return t;
}
function Falls({ night }: { night: boolean }) {
  const mat = useRef<T.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ t: { value: 0 }, moon: { value: 0 } }), []);
  useFrame(({ clock }) => {
    if (!mat.current) return;
    mat.current.uniforms.t.value = clock.elapsedTime;
    mat.current.uniforms.moon.value = night ? 1 : 0;
  });
  return (
    <group position={[-898, 97, -2474]}>
      <mesh rotation-x={-0.18}>
        <planeGeometry args={[44, 82]} />
        <shaderMaterial
          ref={mat}
          uniforms={uniforms}
          side={T.DoubleSide}
          vertexShader={`varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 tex;uniform float t,moon;void main(){
 float x=(tex.x-.5)*(.71+.34*tex.y)+.5+.019*sin(tex.y*16.+t*2.)+.007*sin(66.*tex.y+t*6.);if(x>.59&&x<.72||x<.03||x>.97)discard;
 float streak=sin(132.*x+sin(tex.y*11.+t*6.))*.16+.26*tex.y+.11*sin(48.*tex.y+t*12.+sin(x*63.)*4.);
 gl_FragColor=vec4(mix(vec3(.3,.76,.79),vec3(.96,1.,1.),.83-streak)*mix(vec3(1.),vec3(.22,.33,.51),moon),1.);
 #include <colorspace_fragment>
 }`}
        />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={i}
          position={[i * 4 - 23, -37, 8 + 4 * sin(i)]}
          scale={[10, 6 + 3 * cos(i), 12]}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#daf8ef" />
        </mesh>
      ))}
    </group>
  );
}
export function Calder({
  space,night,
  plots,
}: {
  night: boolean;
  space: import("@/game/airspace").Space;
  plots: Parameters<typeof atlas>[0];
}) {
  const tiles = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => {
        const tiles = Array.from({ length: 16 }, (_, j) =>
          patch(
            (i % 6) * 4 + (j % 4) - 12,
            Math.floor(i / 6) * 4 + Math.floor(j / 4) - 12,
          ),
        );
        const g = grove();
        for (const tile of tiles)
          for (const kind of Object.keys(g) as (keyof Grove)[])
            g[kind].push(...tile.g[kind]);
        const wet = tiles.flatMap((t) => (t.sea ? [t.sea] : []));
        return {
          soil: mergeGeometries(tiles.map((t) => t.soil))!,
          sea: wet.length ? mergeGeometries(wet) : null,
          g,
        };
      }),
    [],
  );
  const route = useMemo(() => highway(), []);
  useLayoutEffect(()=>{
    const release=route.barriers.map(b=>space.physical.add(b));
    return ()=>release.forEach(fn=>fn());
  },[space,route]);
  const water = useMemo(
    () =>
      new T.ShaderMaterial({
        uniforms: {
          heights: { value: atlas(plots) },grain,wet,sunVector,
          veil: { value: new T.Color() },
          visibility: { value: new T.Vector2(4250,10000) },
          t: { value: 0 },
          dark: { value: 0 },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
      }),
    [plots],
  );
  useEffect(
    () => () => {
      water.uniforms.heights.value.dispose();
      water.dispose();
    },
    [water],
  );
  useFrame(({ clock, scene }) => {
    if (scene.fog instanceof T.Fog) {
      water.uniforms.veil.value.copy(scene.fog.color);
      water.uniforms.visibility.value.set(scene.fog.near, scene.fog.far);
    }
    Object.assign(water.uniforms.t,{value:clock.elapsedTime});
    Object.assign(water.uniforms.dark,{value:1-daylight.value*(1-wet.value*.46)});
  });
  return (
    <>
      {tiles.map(({ soil, sea, g }, i) => (
        <group key={i}>
          <mesh geometry={soil} receiveShadow>
            <meshStandardMaterial vertexColors roughness={1} onBeforeCompile={terrainFinish} />
          </mesh>
          {sea && <mesh geometry={sea} material={water} />}
          <Forest g={g} />
        </group>
      ))}
      <Falls night={night} />
      <mesh geometry={route.geo} receiveShadow>
        <meshStandardMaterial side={T.DoubleSide} vertexColors onBeforeCompile={groundFinish} />
      </mesh>
      <Forest g={route.g} />
    </>
  );
}
