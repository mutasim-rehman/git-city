"use client";
import { useMemo } from "react";
import * as T from "three";
import type { PositionedBuilding } from "@/lib/types";
import {daylight,grain} from "./Surfaces";
import {painterlyCompile} from "./painterly";
import { parcels } from "@/lib/city/sound";

type Point = [number, number];
type Lot = ReturnType<typeof parcels>[number];
const styles = ["deco", "gothic", "row", "prism", "loft", "mill", "slab"];
const materials = [
  // Pale plaster, sun-washed brick and sea-glass, so shade can read as colour.
  ["#f1d6b4", "#f8ebd2", "#ecc5b2", "#e4aa90"],
  ["#d8c6ba", "#e6d8c4", "#d3c3cc", "#e2dace"],
  ["#d98b70", "#c67a70", "#e6a684", "#cf8480"],
  ["#8cc6d0", "#b2d6dc", "#8dafd6", "#9accc2"],
  ["#eab68e", "#e4dac8", "#d89c8c", "#f4e2c8"],
  ["#d88a6c", "#c48c80", "#e6aa7a", "#d6a686"],
  ["#e2d8c8", "#ece6da", "#cfcedb", "#e6cdbd"],
];
// Loft corresponding polygon rings. UV distances follow individual bays in metres.
class Fabric {
  pos: number[] = [];
  uv: number[] = [];
  tone: number[] = [];
  face: number[] = [];
  idx: number[] = [];
  point(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    c: T.Color,
    k: number,
  ) {
    this.pos.push(x, y, z);
    this.uv.push(u, v);
    this.tone.push(c.r, c.g, c.b);
    this.face.push(k);
  }
  shell(
    base: Point[],
    top: Point[],
    bottom: number,
    height: number,
    col: string,
    k = -1,
  ) {
    const color = new T.Color(col),
      n = base.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        [x, z] = base[i],
        [X, Z] = base[j],
        a = top[i],
        b = top[j],
        p = this.face.length;
      const length = Math.hypot(X - x, Z - z),
        u = Math.max(
          1,
          Math.round(length / (k === 3 ? 1.7 : k === 5 ? 4 : 3.25)),
        );
      this.point(x, bottom, z, 0, bottom, color, k);
      this.point(X, bottom, Z, u, bottom, color, k);
      this.point(a[0], height, a[1], 0, height, color, k);
      this.point(b[0], height, b[1], u, height, color, k);
      this.idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3);
    }
    const p = this.face.length;
    color.multiplyScalar(0.69);
    for (const [x, z] of top) this.point(x, height, z, 0, 0, color, -1);
    for (let i = 1; i < n - 1; i++) this.idx.push(p, p + i + 1, p + i);
  }
  build(b: PositionedBuilding, l: Lot) {
    const { x, z, width: w, depth: d, height: h } = b,
      { seed, kind } = l;
    const k = styles.indexOf(kind);
    const local=b.id.startsWith("lahore-")?["#e19a7c","#eab488","#d99282","#f2cda2","#f4dcbe","#eab9ae"]:
      b.id.startsWith("karachi-")?["#f4e0b0","#ecca9e","#f6eeda","#e4d2ae","#c6dfdc","#f4cfc0"]:
      ["#f4ecd8","#c8e2d4","#f7e4c6","#efcbb0","#cbdaea","#f3d6d6"];
    const col = k===3||k===5||b.sectorId===1?materials[k][seed%4]:local[seed%local.length],
      stone = "#efe4ce",
      metal = "#566a84";
    const ring = (a: number, c: number, cut = 0, dx = 0, dz = 0): Point[] => {
      const L = x + dx - a / 2,
        R = L + a,
        F = z + dz + c / 2,
        B = F - c,
        t = Math.min(a * 0.37, c * 0.37, cut);
      return t
        ? [
            [L + t, B],
            [R - t, B],
            [R, B + t],
            [R, F - t],
            [R - t, F],
            [L + t, F],
            [L, F - t],
            [L, B + t],
          ]
        : [
            [L, B],
            [R, B],
            [R, F],
            [L, F],
          ];
    };
    const box = (
      y: number,
      H: number,
      W: number,
      D: number,
      paint: string,
      style = -1,
      dx = 0,
      dz = 0,
      cut = 0,
    ) => {
      const r = ring(W, D, cut, dx, dz);
      this.shell(r, r, y, y + H, paint, style);
    };
    const spire = (
      y: number,
      H: number,
      W: number,
      D: number,
      dx = 0,
      dz = 0,
      paint = "#477872",
    ) =>
      this.shell(
        ring(W, D, W * 0.17, dx, dz),
        ring(0.36, 0.36, 0.1, dx, dz),
        y,
        y + H,
        paint,
      );
    const crown = (y: number, W: number, D: number) => {
      box(y, 0.65, W + 0.85, D + 0.85, stone);
      box(y + 0.65, 0.6, W, D, metal);
    };
    if((k===2||k===4||k===6)&&seed%3!==1){
      // Stair tower and shaded roof access, offset from the lift core.
      const x0=(seed%2?1:-1)*w*.27;
      box(h+1,2.9,w*.22,d*.27,col,-1,x0,-d*.16);
      box(h+3.9,.25,w*.25,d*.31,stone,-1,x0,-d*.16);
    }
    box(0, 5, w, d * 0.85, k === 3 ? metal : col, k);
    box(4.7, 0.52, w + 0.4, d * 0.88, k === 3 ? metal : stone);
    if (k !== 1 && k !== 0 && k !== 3 && k !== 5) {
      for (let j = 0; j < 2; j++) {
        const dx = w * (j ? 0.24 : -0.27),
          dz = d * (seed % 2 ? 0.22 : -0.22);
        box(h + 1, 1.72, 4.5, 3.4, metal, -1, dx, dz);
        for (let m = -1; m <= 1; m++)
          box(h + 2.75, 0.19, 0.75, 3.42, stone, -1, dx + m * 1.29, dz);
      }
    }
    if (k === 3) {
      const mid = 5 + Math.floor(b.floors * 0.43) * 3.5;
      const r = ring(w, d * 0.84, w * 0.11),
        a = ring(w * 0.92, d * 0.81, w * 0.25, w * 0.035),
        c = ring(w * 0.76, d * 0.76, w * 0.08, -w * 0.09);
      this.shell(r, a, 5, mid, col, k);
      this.shell(a, c, mid, h, col, k);
      const tip = c.map(([px, pz]): Point => [px + 0.9, pz - 0.6]);
      this.shell(c, tip, h, h + 2, "#b8e5f5");
      box(5, h * 0.87, w * 0.19, d * 0.52, metal, 3, w * 0.39, -d * 0.15);
      if (seed % 3 === 0)
        this.shell(
          tip,
          ring(w * 0.4, d * 0.52, 3, -w * 0.17),
          h + 2,
          h + 12,
          col,
          3,
        );
    } else if (k < 2) {
      const y = 5 + Math.floor(b.floors * 0.36) * 3.5,
        top = 5 + Math.floor(b.floors * 0.8) * 3.5;
      box(5, y - 5, w, d * 0.85, col, k);
      crown(y, w, d * 0.85);
      box(y, top - y, w * 0.8, d * 0.74, col, k, 0, 0, w * 0.08);
      box(top, h - top, w * 0.62, d * 0.59, col, k, 0, 0, w * 0.1);
      for (const side of [-1, 1]) {
        box(y, top - y + 3, w * 0.095, d * 0.72, stone, -1, w * 0.34 * side);
        if (k === 1 && seed % 4 === 0)
          for (const end of [-1, 1])
            spire(
              top + 3,
              12,
              w * 0.13,
              w * 0.13,
              w * 0.34 * side,
              d * 0.29 * end,
            );
      }
      if (k === 1 && seed % 4 === 0) {
        spire(
          h,
          Math.min(32, w * 0.86),
          w * 0.64,
          d * 0.6,
          0,
          0,
          seed % 8 ? "#42665f" : "#434454",
        );
      } else if (k === 1 || seed % 3 === 1) {
        crown(h, w * 0.62, d * 0.59);
        box(h + 1, 4, w * 0.42, d * 0.4, metal, -1, w * 0.04);
        if (seed % 3 === 2) {
          box(h + 5, 6, w * 0.31, d * 0.3, col, k, 0, 0, 2);
          crown(h + 11, w * 0.31, d * 0.3);
        } else if (seed % 2) {
          for (const side of [-1, 1])
            box(
              h + 5,
              side === 1 ? 17 : 9,
              0.43,
              0.43,
              metal,
              -1,
              w * side * 0.12,
            );
        }
      } else {
        for (let i = 0; i < 4; i++)
          box(
            h + i * 2.8,
            2.85,
            w * (0.56 - 0.105 * i),
            d * (0.53 - 0.095 * i),
            i % 2 ? stone : col,
            -1,
            0,
            0,
            2,
          );
        if (h > 135) spire(h + 11, seed % 2 ? 31 : 15, 3, 3, 0, 0, "#deb360");
      }
    } else if (k === 6) {
      box(5, h - 5, w * 0.83, d * 0.78, col, k);
      box(0, h + 5, w * 0.25, d * 0.6, "#847870", -1, w * 0.35, -d * 0.14);
      for (let y = 8.5; y < h; y += 10.5) box(y, 0.96, w, d * 0.87, stone);
      box(h, 2, w, d * 0.84, metal);
    } else {
      box(5, h - 5, w, d * 0.85, col, k);
      crown(h, w, d * 0.85);
      if (k === 5) {
        for (let j = 0; j < 3; j++) {
          const dx = ((j - 1) * w) / 3;
          this.shell(
            ring(w / 3, d * 0.81, 0, dx),
            ring(0.18, d * 0.81, 0, dx + w * 0.12),
            h + 1,
            h + 6,
            "#45545b",
          );
        }
        if (seed % 4 === 0)
          box(h, 21, 3, 3, col, -1, -w * 0.38, -d * 0.27, 0.6);
      } else if (k === 2) {
        box(0, h, w * 0.31, 3, col, 2, w * 0.2, d * 0.42, 1);
        box(h - 0.8, 0.63, w + 0.4, d * 0.96, metal);
        for (let j = 0; j < 6; j++)
          box(
            0.15 * j,
            0.16,
            2.2,
            3.3 - j * 0.5,
            stone,
            -1,
            -w * 0.2,
            d * 0.42 + 1.55 - 0.25 * j,
          );
      } else {
        box(h * 0.64, 1, w + 0.36, d * 0.87, stone);
        if (seed % 3 === 0) {
          box(h + 1, 4, 4, 4, metal);
          box(h + 5, 5, 6, 6, "#714932", -1, 0, 0, 2);
          spire(h + 10, 2.5, 7, 7, 0, 0, metal);
        }
      }
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.tone, 3));
    g.setAttribute("era", new T.Float32BufferAttribute(this.face, 1));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

function facade(power: boolean): T.MeshStandardMaterial["onBeforeCompile"] {
  return (shader) => {
    Object.assign(shader.uniforms,{daylight,grain});
    shader.vertexShader =
      "attribute float era; varying vec3 bay; varying vec3 site;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
 bay=vec3(uv,era);site=position;`,
      );
    shader.fragmentShader =
      "uniform float daylight;uniform sampler2D grain; varying vec3 bay; varying vec3 site;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float k=floor(bay.z+.5);
 float glow=0.,glazed=0.;
 vec2 wall=vec2(site.x+site.z,site.y);
 vec4 patina=texture2D(grain,wall*.096)-.5;
 diffuseColor.rgb*=1.+patina.a*.12+patina.b*.07;
 if(k<0.){
   vec2 tile=abs(fract(site.xz*vec2(.61,1.2))-.5);
   diffuseColor.rgb*=1.-.139*step(.46,max(tile.x,tile.y))*(1.-smoothstep(34.,132.,distance(cameraPosition,site)));
 }
 if(k>=0.){
 // Rain streaks below the ledge and a band of occlusion under the reveal.
 float wash=texture2D(grain,wall*vec2(.071,.004)).a;
 diffuseColor.rgb*=1.-.11*(1.-smoothstep(.0,.28,fract((bay.y-5.)/3.5)))*wash;
 bool sheet=k==3.,shop=bay.y<4.69;
 vec2 grid=vec2(bay.x,(bay.y-5.)/3.5);
 if(shop)grid.y=bay.y/4.8;
 vec2 p=fract(grid);float edge=abs(p.x-.5);
 float sill=sheet?.055:shop?.07:k==6.?.33:.18;
 float lintel=sheet?.96:k==1.?.98-edge*.74:k==4.?.88-edge*edge*.64:.82;
 float span=sheet?.473:shop?.426:k==5.?.411:k==6.?.46:k==0.?.29:.305;
 float pane=step(edge,span)*step(sill,p.y)*step(p.y,lintel);
 float shade=fract(sin(dot(floor(grid)+floor(site.xz*.025),vec2(47.7,13.8)))*8961.);
 vec3 V=normalize(cameraPosition-site);
 float refl=clamp(.4-V.y*.55+.08*sin(site.y*.07+site.z*.12),.04,1.);
 vec3 glass=mix(vec3(.040,.090,.165),vec3(.46,.70,.88),pow(refl,1.5))*(sheet?1.28:.86);
 glass+=vec3(.43,.24,.12)*pow(refl,5.)+shade*.03;
 float lit=step(shop?.36:.78,shade)*(1.-daylight)*${power ? "1." : ".26"};
 // Parallax behind glass with a deep lintel, half-drawn blinds and a warm ceiling.
 vec2 room=p-.13*vec2(V.x+V.z,V.y);
 float blind=step(.935-.34*shade,room.y);
 float reveal=smoothstep(.0,.069,min(min(span-edge,p.y-sill),lintel-p.y));
 glass=mix(glass*vec3(.52,.76,.91),glass*vec3(1.08,1.2,1.33),reveal);
 glass=mix(glass,vec3(.35,.32,.25)*(.61+.39*shade),blind*.51);
 glass+=vec3(.15,.067,.027)*step(.89,room.y)*lit;

 float frame=sheet?step(.915,p.y):max(1.-step(.016,edge),1.-step(.018,abs(p.y-.58)));
 if(k==5.)frame=max(frame,1.-step(.05,fract(p.x*5.)));
 if(shop){
   float shelf=step(.89,fract(p.y*5.))*step(p.y,.57);
   glass+=vec3(.19,.12,.052)*(shelf+.36*step(.8,p.y));
   frame=max(frame,step(.944,fract(p.x*2.)));
 }
 glass=mix(glass,vec3(.914,.678,.396),lit*.74)*(1.-frame*.77);
 glass=mix(glass,vec3(.910,.835,.647),lit*.22);
 glow=lit*pane*(1.-frame)*(1.-smoothstep(170.,680.,distance(cameraPosition,site))*.85);
 vec2 course=wall*vec2(1.83,4.7);
 course.x+=.5*mod(floor(course.y),2.);
 vec2 mortar=abs(fract(course)-.5);
 float brick=max(smoothstep(.445,.477,mortar.y),smoothstep(.468,.5,mortar.x));
 float laid=1.-smoothstep(.08,.63,fwidth(course.y));
 if(k==2.||k==5.||k==4.){
   float tint=texture2D(grain,(floor(course)+.5)/256.).b;
   diffuseColor.rgb*=1.+laid*((tint-.5)*.26+.22*brick);
 }
 float ao=1.-.32*(1.-smoothstep(0.,.19,abs(p.y-.91)))*step(edge,.39);
 glass*=.62+.38*smoothstep(0.,.1,min(span-edge,lintel-p.y));
 diffuseColor.rgb*=mix(ao,1.,smoothstep(32.,100.,length(cameraPosition-site)));
 diffuseColor.rgb*=.93+.07*shade;
 diffuseColor.rgb*=1.-.20*step(span,edge)*step(edge,span+.04);
 if(k==0.||k==1.)diffuseColor.rgb*=.88+.20*step(.38,edge);
 if(k==2.||k==4.)diffuseColor.rgb+=.12*step(sill-.055,p.y)*step(p.y,sill)*step(edge,.37);
 float lod=smoothstep(.22,.85,max(fwidth(grid.x),fwidth(grid.y)));
 glazed=mix(pane*(1.-frame),sheet?.8:.29,lod);
 diffuseColor.rgb=mix(diffuseColor.rgb,glass,mix(pane,sheet?.89:.38,lod));
 }
 // Towers cool a little towards the street instead of turning grey.
 diffuseColor.rgb*=mix(vec3(.84,.86,.93),vec3(1.),smoothstep(0.,36.,site.y))*(.72+.28*smoothstep(.04,1.6,site.y));
 `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\n roughnessFactor=mix(.86,.16,glazed);",
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "#include <metalnessmap_fragment>\n metalnessFactor=.39*glazed;",
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
 totalEmissiveRadiance+=vec3(.914,.678,.396)*glow*1.18;`,
        );
    painterlyCompile(shader, 0.22);
  };
}
export function FabricCity({
  buildings,
  powered,
  skipBuildingIds,
}: {
  buildings: PositionedBuilding[];
  powered: number;
  skipBuildingIds?: ReadonlySet<string>;
}) {
  const meshes = useMemo(() => {
    const slots = parcels(),
      cells = new Map<string, number[]>();
    buildings.forEach((b, i) => {
      if (skipBuildingIds?.has(b.id)) return;
      const key =
        b.sectorId + "/" + Math.floor(b.x / 340) + "/" + Math.floor(b.z / 340);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key)!.push(i);
    });
    return Array.from(cells, ([key, indices]) => {
      const f = new Fabric();
      for (const i of indices) f.build(buildings[i], slots[i]);
      return {
        key,
        id: buildings[indices[0]].sectorId,
        geometry: f.geometry(),
      };
    });
  }, [buildings, skipBuildingIds]);
  return (
    <>
      {meshes.map(({ key, id, geometry }) => {
        const lit = !!(powered & (1 << id));
        return (
          <mesh key={key} geometry={geometry} castShadow receiveShadow>
            <meshStandardMaterial
              key={Number(lit)}
              vertexColors
              roughness={0.72}
              customProgramCacheKey={() => "fabric-paint" + Number(lit)}
              onBeforeCompile={facade(lit)}
            />
          </mesh>
        );
      })}
    </>
  );
}
