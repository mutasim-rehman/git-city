import {shopPaint,streetHouse,storefrontShade} from "./Frontage";
import type {CityId} from "../../lib/types";
import * as T from "three";
import { shores } from "../../lib/city/sound";
import type {PositionedBuilding} from "../../lib/types";
import {hash} from "../../lib/district/architecture";
export const venues = [
  ["SHALIMAR", "BAKERY", "#a64034", "#ffdb78"],
  ["MARGALLA", "CHAI & TANDOOR", "#993c28", "#ffb859"],
  ["CRESCENT", "PHARMACY", "#1d6e5c", "#8affd1"],
  ["KHYBER", "BOOKS", "#26545a", "#f2bd74"],
  ["POTOHAR", "GENERAL STORE", "#3d6a4c", "#e4f08e"],
  ["SAFFRON", "KARAHI HOUSE", "#8c2b32", "#ffb566"],
  ["SADAF", "ELECTRONICS", "#1b3a5c", "#5be3ff"],
  ["KOHSAR", "CINEMA", "#832640", "#ffca5b"],
  ["QUETTA", "PARATHA CAFE", "#276453", "#ffe388"],
  ["ZARI", "FABRICS", "#7c2d4a", "#ffc470"],
  ["SHIFA", "CLINIC", "#285878", "#a8ecff"],
  ["CHINAR", "BODEGA", "#8f4b2b", "#ffcf73"],
  ["BLUE AREA", "SUPERMART", "#1e5148", "#88f2be"],
  ["KASHMIR", "PINK TEA", "#7d3556", "#ffbad3"],
  ["AL-NOOR", "AUTO WORKS", "#47423c", "#ffad47"],
  ["SERAI", "HOTEL", "#1c334a", "#f5c469"],
  ["ZAIQA", "DHABA", "#b85026", "#ffdf78"],
  ["ROAST", "COASTAL CAFE", "#2a4440", "#f6a562"],
  ["NOOR", "OPTICS", "#2b4257", "#86e5ff"],
  ["PORT", "MARKET", "#923b37", "#ffad79"],
  ["VOLT", "ARCADE", "#3a256c", "#dc64ff"],
  ["RAWAL", "TYRE & WASH", "#264861", "#7ae2ff"],
  ["MEHRAN", "RECORDS", "#333d52", "#ff9b52"],
  ["ORBIT", "JAZZ CLUB", "#41234e", "#ff4278"],
  ["RIVET", "WORKSHOP", "#4a453d", "#fcb048"],
  ["INDUS", "LOGISTICS", "#594139", "#ffae70"],
  ["UNION", "ROASTERS", "#642e23", "#ffc579"],
  ["PIP", "PASTRIES", "#ae5036", "#ffb548"],
];
const milk = "#ffedc6",
  iron = "#25303d",
  wood = "#925138",
  leaf = "#318254",
  gold = "#d59549";
type Piece = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number,
  number,
  number,
];
export type Shape = "screen" | "arch" | "stone" | "bulb" | "ball" | "pole" | "canopy" | "shade" | "pool" | "glass";
type Module = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
};
function streetDetails(b: PositionedBuilding): Module[] {
  const seed = hash(b.id),
    w = b.width * 0.86,
    front = b.depth * 0.42;
  const stone =
    b.city === "lahore"
      ? "#ccad85"
      : b.city === "karachi"
        ? "#d1bb91"
        : "#c8c6b5";
  const metal = ["#354658", "#635b4e", "#324c46", "#594b56"][seed % 4];
  const parts: Module[] = [];
  const add = (
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    color: string,
  ) =>
    parts.push({
      x: b.x + x,
      y,
      z: b.z + z,
      w: width,
      h: height,
      d: depth,
      color,
    });
  // Recessed entry, projecting canopy, stone jambs and steps.
  add(0, 1.65, front + 0.025, 2.35, 3.3, 0.16, "#142b36");
  for (const x of [-1.45, 1.45])
    add(x, 1.9, front + 0.18, 0.42, 3.8, 0.48, stone);
  add(0, 3.7, front + 0.8, 4.3, 0.22, 1.85, metal);
  for (let i = 0; i < 3; i++)
    add(0, 0.12 + i * 0.16, front + 1.3 - i * 0.35, 3.4, 0.24, 0.6, stone);
  const bays = Math.max(2, Math.floor(w / 3.4));
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * w;
    add(x, 2, front + 0.16, 0.23, 4, 0.42, stone);
  }
  // Match the rectangular lower storeys in Fabric. Each opening sits
  // behind a projected reveal. Sloped curtain walls use their own shader.
  const kind=b.architecture;
  if(kind!=="prism"&&kind!=="slab"){
    const street=shores[b.sectorId];
    const sign=Math.sign(Math.round((b.z-street.z)/street.d)*street.d+street.z-b.z);
    const facade=sign*b.depth*.425;
    const n=Math.max(1,Math.round(b.width/(kind==="mill"?4:3.25)));
    const bay=b.width/n;
    const ornate=kind==="gothic"||kind==="deco";
    const lintel=kind==="row"?"#edc5a0":kind==="mill"?metal:stone;
    const count=Math.min(4,Math.floor((b.height-5)/3.5),ornate?Math.floor((b.floors??(b.height-5)/3.5)*.36):6);
    for(let level=0;level<count;level++){
      const y=6.75+level*3.5;
      for(let i=0;i<n;i++){
        const x=(i+.5)*bay-b.width/2;
        const radius=bay*(kind==="mill"?.422:.318);
        add(x,y-1.18,facade+.153*sign,radius*2+.38,.165,.54,lintel);
        add(x,y+1.28,facade+.14*sign,radius*2+.39,ornate?.27:.14,.42,lintel);
        for(const side of [-1,1])
          add(x+side*(radius+.075),y,facade+.071*sign,.138,2.31,.23,lintel);
      }
    }
    if(ornate)for(const side of [-1,1]){
      const x=side*(b.width/2-.28);
      add(x,5+count*1.75,facade+.19*sign,.5,count*3.5,.55,stone);
      add(x,5.19+count*3.5,facade+.24*sign,.83,.28,.75,stone);
    }
  }
  const floors = Math.min(b.floors, 9);
  for (let f = 1; f <= floors && [0, 2, 4, 6].includes(b.sectorId); f++) {
    const y = 5 + (f - 1) * 3.5;
    if (y > b.height - 1) break;
    const balcony = (f + (seed % 3)) % 3 === 0;
    const span = w * (balcony ? 0.83 : 0.94);
    add(0, y - 0.05, front + 0.24, span, 0.16, balcony ? 1.7 : 0.58, stone);
    if (balcony) {
      add(0, y + 1, front + 1.02, span, 0.11, 0.11, metal);
      for (let j = 0; j <= bays * 2; j++)
        add(
          (j / (bays * 2) - 0.5) * span,
          y + 0.48,
          front + 1.02,
          0.07,
          0.94,
          0.07,
          metal,
        );
      for (const x of [-span * 0.5, span * 0.5])
        add(x, y + 0.48, front + 0.56, 0.08, 0.94, 1.02, metal);
    } else if (b.city === "karachi" || (seed + f) % 3 === 0) {
      for (let j = 0; j < bays; j++)
        add(
          ((j + 0.5) / bays) * w - w / 2,
          y + 2.62,
          front + 0.34,
          (w / bays) * 0.72,
          0.12,
          0.9,
          stone,
        );
    }
  }
  for (const x of [-w * 0.35, w * 0.35]) {
    add(x, 0.52, front + 0.68, 1.2, 1.04, 1.05, metal);
    add(x, 1.2, front + 0.68, 1.05, 0.45, 0.91, "#486b43");
  }
  add(
    0,
    b.height + 0.45,
    -b.depth * 0.08,
    w * 0.45,
    0.14,
    b.depth * 0.38,
    metal,
  );
  return parts;
}


export const cell=(x:number,z:number)=>Math.floor(x/144)+","+Math.floor(z/144);
export function shops(){
  const sites:{x:number;z:number;angle:number;venue:number;seed:number}[]=[];
  function shop(x:number,z:number,angle:number,venue:number,seed:number){sites.push({x,z,angle,venue,seed})}
   {
    shop(18, -238, -Math.PI / 2, 1, 1);
    shop(18, -269, -Math.PI / 2, 3, 2);
    shop(-18, -294, Math.PI / 2, 2, 3);
  }
  // Free-standing shops in the civic blocks, facing the primary boulevard.
  for(const id of [1,2,3,4,5,6]){
    const h=shores[id]
    const palette=[0,4,20,8,12,16,24][id]
    for(const side of [-1,1])for(const row of [-1,1]){
      const Z=h.z+row*36, X=h.x+side*18
      const v=palette+(side>0?1:0)+(row>0?2:0)
      shop(X,Z,-side*Math.PI/2,v,v+1)
      if(id===3||id===2)shop(X,h.z+row*80,-side*Math.PI/2,palette+(v+2)%4,v+2)
    }
  }

  return sites;
}
export function shell({x,z,angle,venue,seed}:ReturnType<typeof shops>[number]){
  const area=Math.floor(venue/4);
  const levels=area===1?6+seed%3:area===6?1:area===5?4:2+seed%3;
  return {x:x-3*Math.sin(angle),z,h:6.5+levels*4.4,color:venues[venue][2]};
}
export interface PrepareOptions {
  skipBuildingIds?: readonly string[];
  revision?: string;
  requestId?: number;
}
export function prepare(
  buildings:PositionedBuilding[],
  key:string,
  night:boolean,
  city:CityId="islamabad",
  options?:PrepareOptions,
){
  const start=performance.now();
  const skipSet=options?.skipBuildingIds?.length?new Set(options.skipBuildingIds):null;
  const activeBuildings=skipSet?buildings.filter(b=>!skipSet.has(b.id)):buildings;
  const parts: Record<Shape, Piece[]> = {
    arch: [],screen: [],stone: [],
    ball: [],
    pole: [],
    bulb: [],
    canopy: [],
    shade: [],
    pool: [],
    glass: [],
  };
  const xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  function shop(
    x: number,
    z: number,
    angle: number,
    venue: number,
    seed: number,
    park = false,
    kiosk = park,
  ) {
    const [, , brand, accent] = venues[venue],
      base = shopPaint(city, venue, brand),
      c = Math.cos(angle),
      s = Math.sin(angle);
    const pos = (u: number, v: number) => [
      x + c * u + s * v,
      z - s * u + c * v,
    ];
    function put(
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      color: string,
      shape: Shape = "stone",
      pitch = 0,
      roll = 0,
    ) {
      const [X, Z] = pos(u, v);
      parts[shape].push([X, y, Z, w, h, d, color, angle, pitch, roll]);
    }
    function label(
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      turn: number,
      line: number,
    ) {
      const [X, Z] = pos(u, v),
        a = angle + turn,
        k = xyz.length / 3;
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        xyz.push(
          X + Math.cos(a) * w * (i - 0.5),
          y + h * (j - 0.5),
          Z - Math.sin(a) * w * (i - 0.5),
        );
        uv.push(
          ((venue % 4) * 512 + 3 + 506 * i) / 2048,
          1 -
            (Math.floor(venue / 4) * 288 + line * 144 + 3 + 138 * (1 - j)) /
              2048,
        );
      }
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const shadow = (u: number, v: number, w: number, d: number) =>
      put(u, 0.225, v, w, 0.99 * d, 1, "#190f23", "shade", -Math.PI / 2);
    function person(u: number, v: number, i: number, seated = false) {
      const skin = ["#99543a", "#dd9662", "#f0b684", "#754336"][i % 4],
        shirt = [accent, "#ed6547", "#fff6ce", "#377aa2", "#3f976f", "#7a4a86"][
          i % 6
        ],
        y = seated ? -0.24 : 0;
      shadow(u, v, 1.69, 0.89);
      for (const side of [-1, 1]) {
        put(
          u + side * 0.14,
          0.67 + y * 0.5,
          v + 0.1 * side,
          0.195,
          0.87 + y,
          0.23,
          iron,
          "stone",
          side * 0.13,
        );
        put(
          u + side * 0.14,
          0.31,
          v + 0.13 * side,
          0.24,
          0.18,
          0.38,
          "#382b2c",
        );
        put(
          u + side * 0.35,
          1.35 + y,
          v,
          0.195,
          0.69,
          0.25,
          shirt,
          "stone",
          side * 0.28,
        );
        put(
          u + side * 0.35,
          1.01 + y,
          v - 0.1 * side,
          0.17,
          0.21,
          0.18,
          skin,
          "ball",
        );
      }
      put(u, 1.34 + y, v, 0.58, 0.84, 0.43, shirt);
      put(u, 1.99 + y, v, 0.55, 0.63, 0.53, skin, "ball");
      put(u, 2.17 + y, v - 0.045, 0.61, 0.42, 0.6, i % 3 ? iron : gold, "ball");
      if (i % 2) put(u, 2.25 + y, v + 0.08, 0.65, 0.12, 0.7, shirt, "pole");
    }
    function planter(u: number, v: number) {
      shadow(u, v, 2.2, 1.65);
      put(u, 0.63, v, 1.14, 0.92, 1.14, base, "pole");
      put(u, 1.04, v, 1.24, 0.12, 1.24, gold, "pole");
      for (let j = -1; j <= 1; j++) {
        put(
          u + 0.38 * j,
          1.43 + ((0.21 * (j + 1)) % 2),
          v,
          0.93,
          1.19,
          0.97,
          j ? leaf : "#5c9e48",
          "ball",
        );
        put(
          u + 0.36 * j,
          1.85,
          v + 0.36,
          0.33,
          0.29,
          0.29,
          j ? accent : milk,
          "ball",
        );
      }
    }
    // Flank alternate courts with a stall and a vendor beneath the lanterns.
    if (
      !park &&
      [0, 1, 2, 5].includes(Math.floor(venue / 4)) &&
      seed % 3 !== 0
    ) {
      const alley = Math.round(z / 105) * 105 < z ? 1 : -1;
      const u = -alley * s * 17;
      put(u, 1.09, -6, 3.9, 1.85, 2.05, wood);
      put(u, 2.06, -6, 4.3, 0.19, 2.37, milk);
      for (const j of [-1, 1])
        put(u + j * 1.77, 2.86, -6.59, 0.14, 4.49, 0.14, iron);
      for (let j = -3; j <= 3; j++) {
        put(
          u + j * 0.66,
          4.69,
          -6,
          0.67,
          0.22,
          3.52,
          j % 2 ? accent : milk,
          "stone",
          0.18,
        );
        put(
          u + j * 0.49,
          2.34,
          -5.45,
          0.37,
          0.49,
          0.36,
          j % 3 ? gold : leaf,
          "pole",
        );
      }
      person(u, -7.51, seed + 5);
      planter(u + alley * s * 2.66, -4.91);
      if (seed % 2 === 1) person(u - 0.42, -3.77, seed + 4);
    }
    if (kiosk) {

      put(0, 6.24, -3, 20, 0.6, 7, milk);
      for (const edge of [-1, 1]) {
        put(9.51 * edge, 2.95, -3, 0.11, 3.76, 4.19, iron);
        for (let j = -1; j <= 1; j++) {
          put(
            9.6 * edge,
            2.97,
            -3 + j * 1.25,
            0.11,
            3.37,
            1.1,
            night?"#e09c59":"#3c5b66",
            night?"bulb":"stone",
          );
          put(9.68 * edge, 3.71, -3 + j * 1.25, 0.12, 0.1, 1.22, iron);
        }
        put(9.63 * edge, 4.95, -3, 0.43, 0.24, 4.74, gold);
      }
      // The park's shops occupy the ground floor of narrow walk-ups.
      const area=Math.floor(venue/4)
      const levels=area===1?6+seed%3:area===6?1:area===5?4:2+seed%3,top=6.5+levels*4.4
      const wall=area===1?"#ad8963":area===5?"#d9e5df":area===2?"#513757":area===6?"#9e5434":["#c69068","#e3ae72","#ad684e","#77a39c"][seed%4],tile=seed%2?"#364459":"#435e61"
      if(area===0||area===3||area===4||area===2&&city!=="karachi"){
        streetHouse(city,seed,levels,night,put)
      }else{
      put(0,(top+6.5)/2,-3,19,top-6.5,6,wall)
      for(let level=0;level<levels;level++){
        const y=8.65+level*4.4
        put(0,y-2.05,-3,19.45,.24,6.48,milk)
        for(const side of [-1,1]){
          put(9.23*side,y,-.04,.51,4.25,.5,milk)
          put(9.52*side,y,-3,.14,3,2.6,iron)
          put(9.62*side,y,-3,.15,2.78,2.29,night?"#ffa354":"#375365",night?"bulb":"stone")
          for(const u of [-1,0,1])put(9.73*side,y,-3+u*1.15,.18,3,.14,milk)
          put(9.7*side,y+.52,-3,.24,.12,2.6,milk)
          put(9.83*side,y-1.55,-3,.85,.3,3.2,milk)
          put(9.98*side,y-1.21,-3,.58,.48,2.6,"#804639")
          for(let j=-3;j<=3;j++){
            put(10.03*side,y-.93,-3+j*.38,.78,.63,.68,j%2?"#608139":"#41643d","ball")
            put(10.36*side,y-.74,-3+j*.38,.29,.27,.3,j%2?"#ff765b":"#ffc655","ball")
          }
        }
        for(let j=-2;j<=2;j++){
          const u=j*3.55, warm=night&&Math.abs(j*3+level*5+seed)%7<4
          put(u,y,.06,2.35,3.28,.25,milk)
          put(u,y,.21,1.96,2.95,.12,iron)
          put(u,y,.3,1.68,2.65,.08,warm?(j%2?"#ffab57":"#ffce82"):"#234157",warm?"bulb":"stone")
          for(const edge of [-1,1]){
            put(u+edge*.94,y,.42,.16,2.99,.47,milk)
            put(u+edge*.69,y,.36,.23,2.59,.035,warm?"#d68047":"#446176")
          }
          put(u,y+1.31,.46,1.86,.12,.49,iron)
          put(u,y-1.39,.45,2.12,.13,.62,milk)
          put(u,y+.56,.36,1.86,.11,.1,gold)
          put(u,y,.36,.09,2.82,.1,iron)
          put(u,y+1.67,.28,2.6,.18,.62,milk)
          if((j+level+seed)%2===0){
            put(u,y-1.52,.54,2.98,.25,1.3,milk)
            put(u,y-.53,1.1,2.88,.1,.13,iron)
            for(let k=-4;k<=4;k++)put(u+k*.34,y-1,1.1,.065,.92,.065,iron)
          }else for(let k=-1;k<=1;k++)put(u+k*.73,y+1.28,.63,.74,.14,1.23,k===0?milk:base,"stone",.44)
        }
      }
      for(let k=0;k<3;k++)put(0,top+.21*k,-3,19.6+.48*k,.24,6.7+.35*k,k===1?gold:milk)
      if(area===1){
        for(let j=-3;j<=3;j++){
          const h=12-Math.abs(j)*2.7
          put(j*2.64,top+h/2,-3,2.6,h,6,tile)
          put(j*2.64,top+h/2,.2,.3,h,.4,gold,"bulb")
        }
        for(const side of [-1,1])for(const j of [-1,1])put(side*9.61,(top+6)/2,-3+j*2,1,top-5,1,milk)
      }else if(area===5||area===4){
        for(let j=0;j<=levels;j++){
          const y=6.5+j*4.4
          put(0,y,-2.3,21,.4,9.8,milk)
          put(0,y+.74,2.5,20.8,1.13,.12,"#55949b")
          for(const side of [-1,1])put(side*10.34,y+.74,-2.34,.12,1.13,9.73,"#55949b")
        }
        for(let j=-3;j<=3;j++)put(j*2.31,top+1.62,-2,2.9,2.7,3.3,j%2?"#63844c":leaf,"ball")
      }else if(area===2){
        for(let j=0;j<4;j++)put(0,top+.73*j,-3,21-j*.57,.31,8, j%2?accent:"#ff747a","bulb")
        for(const side of [-1,1]){
          put(side*9.88,top*.55,-3,.42,top*.65,2.1,base)
          for(let n=0;n<5;n++)put(side*10.2,top*.35+n*1.88,-3,1.39,1.6,1.39,n%2?accent:"#ff6042","ball")
        }
      }else if(area===6){
        for(let j=-3;j<=3;j++)put(j*2.76,top+1,-3,3.9,.35,7.5,tile,"stone",0,.48)
        for(const j of [-6,6])put(j,top+2,-3,1.8,4,1.8,iron,"pole")
      }else{
      for(let k=0;k<10;k++)put(0,top+.8+k*.29,-3,20-.4*k,.35,7.3-.39*k,tile)
      for(const u of [-6,0,6]){
        put(u,top+1.55,-.42,2.15,1.92,1.74,milk)
        put(u,top+1.56,.47,1.45,1.49,.12,iron)
        put(u,top+2.61,-.38,2.59,.25,2.13,tile)
      }
      put(6,top+3.55,-4,1.3,2.5,1.25,wall)
      put(6,top+4.9,-4,1.6,.27,1.55,milk)
      }
      }
      label(9.78,5.13,-3,5.18,1.52,Math.PI/2,1)
      label(-9.78,5.13,-3,5.18,1.52,-Math.PI/2,1)
    }
    // Stone plinth, deep door surround and lit display bays.
    put(0, 0.1, 2.94, 23, 0.21, 6.7, "#b9a38b");
    if(kiosk){
      // Continuous apron from building to parking lane.
      put(0,.072,7,23,.23,1.89,"#a39182");
      for(let j=-5;j<=5;j++){
        put(2*j,.16,7.85,1.972,.2,.34,"#cab79c");
        put(2*j,.192,6.96,.028,.009,1.46,"#746662");
      }
    }
    for (let i = -5; i <= 5; i++)
      put(i * 2, 0.211, 2.95, 0.032, 0.009, 6.6, "#938476");
    for(let j=0;j<5;j++) put(0,.214,j*1.28,22.9,.009,.038,"#897665")
    put(0,.13,6.22,23,.28,.31,milk)
    shadow(0, 0.6, 30, 6);
    put(0, 2.49, 0.16, 18.8, 4.8, 0.42, base);
    put(0, 1.99, 0.41, 2.66, 3.58, 0.09, "#172331");
    put(0, 1.98, 0.49, 0.095, 3.53, 0.08, gold);
    for(const edge of [-1,1]){
      put(edge*.66,2.44,.482,1.08,2.27,.033,"#32515c");
      put(edge*.66,3.35,.525,1.17,.055,.061,gold);
      put(edge*.19,1.86,.61,.075,.66,.085,gold,"pole");
      put(edge*.66,1.08,.5,1.06,.23,.08,wood);
    }
    for (let i = 0; i < 3; i++)
      put(
        0,
        0.25 + i * 0.13,
        1.28 - i * 0.23,
        3.2,
        0.15,
        1.27 - i * 0.28,
        milk,
      );
    for (const side of [-1, 1]) {
      put(1.67 * side, 2.1, 0.86, 0.36, 4, 1.51, milk);
      // Projecting display cabinets around a recessed entrance. The dark
      // backing isolates merchandise from the permanent building shell.
      const centre=5.27*side;
      put(centre,2.1,.395,6.7,3.36,.045,iron);
      put(centre,2.2,.436,6.44,2.87,.034,night?"#c28051":"#693e30","bulb");
      put(centre,2.27,1.325,6.45,2.84,.024,"#92cfe1","glass");
      for(const end of [-1,1]){
        put(centre+end*3.24,2.14,.93,.16,3.3,1.03,base);
        put(centre+end*2,3.41,.94,.09,.56,.09,iron,"pole");
        put(centre+end*2,3.1,.94,.57,.26,.57,gold,"canopy");
        put(centre+end*2,2.96,.94,.33,.13,.33,milk,"bulb");
      }
      for(let j=-1;j<=1;j++)put(centre+j*1.61,2.1,1.4,.092,3.3,.16,base);
      const bakery=[1,2,8,11,12,15].includes(venue);
      const stacks=[9,13,24,27].includes(venue);
      for(let row=0;row<(stacks?3:2);row++){
        const y=1.24+row*(stacks?.54:.74);
        put(centre,y,.92,6.34,.085,.83,wood);
        put(centre,y,.99,6.32,.046,.76,gold);
        for(let i=0;i<(stacks?18:10);i++){
          const u=centre+(i-(stacks?8.5:4.5))*(stacks?.337:.6);
          const hue=[accent,milk,base,gold,"#a34f34","#577d64"][(i*5+row+seed)%6];
          if(stacks){
            const h=.32+.12*Math.sin(i*3+row);
            put(u,y+.05+h/2,.9,.29,h,.43,hue);
          }else if(bakery){
            put(u,y+.105,1,.51,.12,.51,milk,"pole");
            put(u,y+.26,1,.47,.24,.47,(row+i)%2?"#e99b4b":"#ffce91","ball");
            if(i%2)put(u,y+.4,1,.14,.15,.14,"#dc4141","ball");
          }else{
            put(u,y+.24,.92,.3,.41,.3,hue,"pole");
            put(u,y+.51,.92,.14,.15,.14,gold,"pole");
            put(u,y+.24,.92,.31,.13,.31,milk,"pole");
          }
        }
      }
      put(5.27 * side, 1, 1.35, 6.7, 0.61, 0.28, base);
      put(5.27 * side, 2.85, 1.36, 6.7, 0.14, 0.18, iron);
      put(9 * side, 2.43, 0.83, 0.67, 4.7, 1.7, milk);
      put(9 * side, 4.46, 0.9, 1.05, 0.39, 1.84, gold);
      if(kiosk)storefrontShade(city,put,side,base);
      if(!kiosk||city==="lahore")for (let j = 0; j < 9; j++) {
        const u = side * (2.12 + j * 0.8),
          color = j % 2 && ![3,5,9,13,14,17,21,24].includes(venue) ? milk : base;
        put(u, 3.95, 2.27, 0.81, 0.16, 2.43, color, "stone", 0.31);
        put(u, 3.43, 3.4, 0.8, 0.4, 0.14, color);
        if([1,2,8,11,12].includes(venue))put(u,3.25,3.4,.8,.29,.15,color,"ball");
        else put(u,3.26,3.4,.8,.055,.18,accent);
      }
      planter(side * 8.3, 2.54);
    }
    put(0, 5.21, 0.64, 19.6, 1.61, 1.48, base);
    put(0, 6.14, 0.71, 20, 0.27, 1.78, milk);
    put(0, 4.44, 0.76, 19.7, 0.12, 1.6, gold, "bulb");
    label(-3.9, 5.22, 1.4, 7.62, 1.48, 0, 0);
    label(4, 5.22, 1.4, 7.62, 1.48, 0, 1);
    if (night) for(const edge of [-1,1])
      put(edge*5.2,.238,2.7,11,8.8,1,accent,"pool",-Math.PI/2);
    // Blade signs read from both directions. Keep a clear path below them.
    const side = seed % 2 ? 1 : -1,
      U = side * 6.7;
    if (!park) {
      if (venue === 5 || venue === 7 || venue === 20 || venue === 6) {
        const edge = -side * 8.1;
        put(edge, 12.18, 1.9, 0.52, 10.6, 2.02, base);
        for (const dir of [-1, 1])
          for (let i = 0; i < 5; i++) {
            put(
              edge + dir * 0.28,
              8.1 + i * 2.05,
              1.85,
              0.12,
              1.35,
              1.37,
              i % 2 ? accent : milk,
              "bulb",
            );
            put(edge + dir * 0.36, 8.1 + i * 2.05, 1.85, 0.1, 0.79, 0.81, base);
          }
      }

      put(U, 13.18, 2.72, 0.21, 0.22, 5.61, iron);
      put(U, 12.05, 3.26, 0.45, 2.35, 5.19, base);
      put(U, 10.84, 3.26, 0.49, 0.13, 5.32, accent, "bulb");
      for (const dir of [-1, 1])
        label(
          U + dir * 0.24,
          12.04,
          3.26,
          5.14,
          2.29,
          (dir * Math.PI) / 2,
          seed % 2,
        );
      for (let j = 0; j < 4; j++) {
        const y = 7.4 + j * 3.5;
        for (let m = -3; m <= 3; m++) {
          const u = m * 3.48;
          put(u, y + 1, 0.19, 2.85, 0.26, 0.49, milk);
          put(u, y - 1.64, 0.25, 2.74, 0.24, 0.59, milk);
          if ((j + m + seed) % 5 === 0) {
            put(u, y - 1.52, 0.53, 2, 0.44, 0.69, wood);
            put(u, y - 1.21, 0.5, 2.19, 0.51, 0.71, leaf, "ball");
          }
        }
        if (seed % 3 === 0) {
          put(-3 * side, y - 1.4, 1, 6, 0.14, 2, iron);
          put(-3 * side, y - 0.19, 1.89, 6, 0.13, 0.12, iron);
          for (let m = -5; m <= 5; m++)
            put(-3 * side + m * 0.56, y - 0.83, 1.89, 0.067, 1.23, 0.08, iron);
          for(let tread=0;tread<11;tread++){
            const run=(tread-5)*.377*(j%2?1:-1);
            put(-3*side+run,y-1.27+tread*.318,1.13,.413,.083,1.18,iron);
          }
          put(
            -3 * side,
            y + 0.35,
            1.1,
            5.45,
            0.18,
            .095,
            iron,
            "stone",
            0,
            (j % 2 ? 1 : -1) * 0.69,
          );
        } else
          for (const edge of [-1, 1])
            put(edge * 11.8, y - 0.24, 0.23, 0.58, 3.56, 0.65, milk);
      }
    }
    const dining =
      park || [1, 2, 3, 6, 10, 11, 12, 14, 16, 18, 23, 26].includes(venue);
    if (dining) {
      const u = -side * 5;
      shadow(u, 4.63, 5.31, 3.7);
      put(u, 1, 4.57, 0.15, 1.7, 0.15, iron, "pole");
      put(u, 1.43, 4.57, 2.14, 0.17, 2.14, wood, "pole");
      put(u, 1.71, 4.67, 0.37, 0.43, 0.37, milk, "pole");
      for (const d of [-1, 1]) {
        put(u + d * 1.58, 0.68, 4.61, 0.86, 0.92, 0.86, base);
        put(u + d * 2, 1.46, 4.61, 0.13, 0.88, 0.93, base);
      }
      person(u + 1.58, 4.61, seed, true);
      if (park || seed % 2) {
        put(u, 2.46, 4.57, 0.11, 4.6, 0.11, wood, "pole");
        put(u, 4.47, 4.57, 5.05, 1.35, 5.05, accent, "canopy");
        put(u, 3.82, 4.57, 5.12, 0.18, 5.12, milk, "pole");
      }
    } else {
      put(-side * 5, 0.83, 4.61, 4, 0.19, 1.19, wood);
      put(-side * 5, 1.34, 4.01, 4, 0.92, 0.15, wood);
      for (const d of [-1, 1])
        put(-side * 5 + d * 1.52, 0.53, 4.61, 0.19, 0.72, 1, iron);
    }
    person(side * 3.94, 3.24, seed + 1);
    if (seed % 3 !== 1) person(side * 2.98, 4.44, seed + 3);
    put(side * 6.75, 1.07, 4.58, 1.38, 1.88, 0.16, wood, "stone", -0.16);
    put(side * 6.75, 1.07, 4.7, 1.19, 1.6, 0.08, iron, "stone", -0.16);
    for (let i = 0; i < 4; i++)
      put(
        side * 6.75,
        1.42 - 0.24 * i,
        4.81 + 0.04 * i,
        0.86 - i * 0.11,
        0.065,
        0.09,
        milk,
      );
  }
  // Orient corner shops to the avenue, with a perpendicular arcade for wide lots.
  for (const b of activeBuildings) {
    const id = b.sectorId,
      s = shores[id],
      seed = Math.abs(Math.floor(b.x * 13 + b.z * 41));
    const north = Math.round((b.z - s.z) / s.d) * s.d + s.z;
    if (
      north < b.z &&
      b.width > 30 &&
      b.width < 44
    ) {
      const dir = Math.sign(north - b.z);
      shop(
        b.x,
        b.z + dir * b.depth * 0.425,
        dir === 1 ? 0 : Math.PI,
        [0,4,20,8,12,16,24][id] + (seed % 4),
        seed + 1,
        true,
        false,
      );
    }
    for (const side of [-1, 1]) {
      const x = b.x + (side * b.width) / 2;
      const street = s.x + Math.round((x - s.x) / s.w) * s.w;
      if (Math.abs(x - street) > 18 || Math.sign(street - x) !== side) continue;
      const venue =
        [0,4,20,8,12,16,24][id] +
        ((Math.floor((b.z + 40) / 50) +
          Math.round(street / s.w) * 3 +
          (side > 0 ? 2 : 0) +
          100) %
          4);
      shop(x, b.z, (side * Math.PI) / 2, venue, seed);
      if (b.z > north && (id === 0 || id === 1 || id === 5 || id === 2)) {
        const z = north + s.d / 2;
        // Lantern court in the gap between the two rows of buildings.
        for (let j = 0; j < 3; j++) {
          const X = x - side * (3 + j * 10);
          parts.stone.push([X, 6.94, z, 0.09, 0.09, 24, iron, 0, 0, 0]);
          for (let i = -2; i <= 2; i++) {
            const y = 5.72 + 0.19 * i * i,
              Z = z + i * 3.7;
            parts.pole.push([X, 6.41, Z, 0.08, 1.22, 0.08, iron, 0, 0, 0]);
            parts.bulb.push([
              X,
              y,
              Z,
              1.01,
              1.33,
              1.01,
              i % 2 ? "#ff502d" : "#ffcb65",
              0,
              0,
              0,
            ]);
            parts.stone.push([X, y - 0.64, Z, 0.6, 0.14, 0.6, iron, 0, 0, 0]);
            if (night)
              parts.pool.push([
                X,
                0.17,
                Z,
                9,
                7,
                1,
                "#ff582a",
                0,
                -Math.PI / 2,
                0,
              ]);
          }
        }
        parts.stone.push([
          x - side * 14,
          0.032,
          z,
          32,
          0.14,
          17,
          "#805a58",
          0,
          0,
          0,
        ]);
        for (let k = -1; k <= 1; k++)
          parts.stone.push([
            x - side * 14,
            0.108,
            z + k * 6,
            32,
            0.02,
            0.1,
            gold,
            0,
            0,
            0,
          ]);
      }
    }
  }

  for(const site of shops())if(cell(site.x,site.z)===key)shop(site.x,site.z,site.angle,site.venue,site.seed,true);
  for(const b of activeBuildings)for(const p of streetDetails(b))parts.stone.push([p.x,p.y,p.z,p.w,p.h,p.d,p.color,0,0,0]);
  const o=new T.Object3D(),c=new T.Color();
  const batches=(Object.keys(parts) as Shape[]).filter(k=>parts[k].length).map(kind=>{
    const list=parts[kind],matrix=new Float32Array(list.length*16),color=new Float32Array(list.length*3);
    list.forEach(([x,y,z,w,h,d,tint,yaw,rx,rz],i)=>{
      o.position.set(x,y,z);o.rotation.set(rx,yaw,rz,"YXZ");o.scale.set(w,h,d);o.updateMatrix();
      o.matrix.toArray(matrix,i*16);c.set(tint).toArray(color,i*3);
    });
    return {kind,matrix,color};
  });
  return {
    key,
    night,
    city,
    revision:options?.revision??"stock",
    requestId:options?.requestId??0,
    batches,
    position:new Float32Array(xyz),
    uv:new Float32Array(uv),
    index:new Uint32Array(indices),
    ms:performance.now()-start,
  };
}
export type Block=ReturnType<typeof prepare>;
export function buffers(b:Block){
  return [b.position.buffer,b.uv.buffer,b.index.buffer,...b.batches.flatMap(a=>[a.matrix.buffer,a.color.buffer])];
}
