import { WORLD_DESTINATIONS, destinationAprons, type WorldDestination } from "./landUse";
import { accessDrives, courtyardHomes } from "./housing";
import type { Plant } from "../../components/city/Planting";

export type BoxPart = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
  number?,
];

export interface SignSpec {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  ry: number;
  title: string;
  subtitle?: string;
  bg: string;
  fg: string;
  border: string;
}

interface ColliderSpec {
  x: number;
  z: number;
  hw: number;
  hd: number;
  h: number;
  y: number;
  yaw: number;
  kind: "building" | "counter" | "pole" | "bench" | "planter" | "trunk" | "rail";
  label: string;
}

export type Finish = "solid" | "lit" | "glass" | "round" | "orb" | "canopy";
export interface Batch {
  id: string;
  hours?: WorldDestination;
  parts: Record<Finish, BoxPart[]>;
}

/** Local-to-world helper around an anchor (ax, ay, az, yaw) */
function makeBuilder(
  {solid,lit,glass,round,orb,canopy}: Batch["parts"],
  signs: SignSpec[],
  colliders: ColliderSpec[],
  trunks: Plant[],
  crowns: Plant[],
  ax: number,
  ay: number,
  az: number,
  yaw: number,
) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
    ax + lx * c + lz * s,
    ay + ly,
    az - lx * s + lz * c,
  ];
  const part = (parts: BoxPart[]) => (
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    col: string,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    parts.push([wx, wy, wz, w, h, d, col, rx, rz, yaw + ry]);
  };
  const box = part(solid), glow = part(lit), cylinder = part(round), bulb = part(orb);
  const pane = (
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    d: number,
    col: string,
    ry = 0,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    glass.push([wx, wy, wz, w, h, d, col, 0, 0, yaw + ry]);
  };
  const sign = (
    id: string,
    lx: number,
    ly: number,
    lz: number,
    w: number,
    h: number,
    ry: number,
    title: string,
    subtitle: string | undefined,
    bg: string,
    fg: string,
    border: string,
  ) => {
    const [wx, wy, wz] = toWorld(lx, ly, lz);
    signs.push({ id, x: wx, y: wy, z: wz, w, h, ry: yaw + ry, title, subtitle, bg, fg, border });
  };
  const hit = (
    lx: number,
    lz: number,
    hw: number,
    hd: number,
    h: number,
    kind: ColliderSpec["kind"],
    label: string,
    ry = 0,
    elevation = 0,
  ) => {
    const [wx, , wz] = toWorld(lx, 0, lz);
    colliders.push({ x: wx, z: wz, hw, hd, h, y: ay + elevation, yaw: yaw + ry, kind, label });
  };
  const bistroTable = (lx: number, lz: number, umbrellaCol?: string) => {
    cylinder(lx, 1.02, lz, 1.35, 0.1, 1.35, "#7e4b31");
    cylinder(lx, 0.58, lz, 0.16, 0.84, 0.16, "#2c343d");
    hit(lx,lz,.69,.69,1.06,"bench","Cafe table");
    for (const [cx, cz] of [
      [-0.9, 0],
      [0.9, 0],
      [0, -0.9],
      [0, 0.9],
    ]) {
      box(lx + cx, 0.64, lz + cz, 0.44, 0.1, 0.44, "#9a5f3b");
      box(lx + cx, 0.35, lz + cz, 0.38, 0.58, 0.38, "#333d47");
    }
    if (umbrellaCol) {
      box(lx, 1.65, lz, 0.08, 2.2, 0.08, "#4b382e");
      part(canopy)(lx, 2.84, lz, 3.65, .83, 3.65, umbrellaCol);
      cylinder(lx, 2.42, lz, 3.66, .1, 3.66, "#f5ddad");
    }
  };
  const bike = (lx: number, lz: number, ry: number, col: string) => {
    for(const d of [-.72,.72]){
      const x=lx+Math.sin(ry)*d, z=lz+Math.cos(ry)*d;
      cylinder(x,.67,z,.84,.16,.84,"#28313b",0,ry,Math.PI/2);
      cylinder(x,.67,z,.57,.19,.57,"#b4afb0",0,ry,Math.PI/2);
    }
    box(lx, .87, lz, .26, .4, 1.48, col, 0, ry);
    box(lx, 1.14, lz, .35, .17, .89, "#403634", 0, ry);
    box(lx, 1.25, lz+.45, .12, .62,.13, "#313947", -.26, ry);
    box(lx, 1.54, lz+.35, .68, .09, .12, "#242c33", 0, ry);
    hit(lx,lz,.22,1.03,1.2,"bench","Parked motorbike",ry);
  };
  const tree = (lx: number, lz: number, h = 7, foliage = "#3a6845") => {
    trunks.push([...toWorld(lx,h*.24,lz),.63,h*.81,.63,"#674638"]);
    crowns.push([...toWorld(lx,h*.76,lz),h*.81,h*.77,h*.83,foliage]);
    crowns.push([...toWorld(lx+.8,h*.93,lz-.58),h*.59,h*.42,h*.65,"#688944"]);
    hit(lx,lz,.28,.28,h*.6,"trunk","Shade tree");
  };
  return { box, glow, pane, sign, hit, bistroTable, bike, tree, cylinder, bulb };
}

type Builder = ReturnType<typeof makeBuilder>;
const plaster = "#f0dfbf", timber = "#755442", iron = "#2c3942";

// Alternating recessed display glass and stone fins, with a double door at centre.
function arcade(b: Builder, x: number, z: number, count: number, trim: string) {
  const width = count*3.2;
  b.box(x,2.12,z+.12,width,3.72,.25,iron);
  for(let i=0;i<count;i++) {
    const u=x+(i-(count-1)/2)*3.2;
    const door=i===(count-1)/2;
    b.pane(u,door?1.97:2.24,z+.27,2.91,door?3.39:2.64,.14,door?"#31506a":"#639199");
    b.box(u,2.02,z+.39,.1,3.51,.12,trim);
    b.box(u,3.06,z+.38,2.95,.1,.13,trim);
    if(door) for(const s of [-1,1]) b.box(u+s*.26,1.73,z+.51,.08,1,.11,plaster);
  }
  for(let i=0;i<=count;i++)b.box(x+i*3.2-width/2,2.2,z+.49,.28,3.84,.92,trim);
  b.box(x,4.06,z+.73,width+.9,.33,2.25,trim);
  b.glow(x,3.85,z+1.45,width-.5,.11,.2,"#ffd694");
}

function access(b: Builder, x: number, z0: number, z1: number, width: number, y: number) {
  const mid=(z0+z1)/2, depth=z1-z0;
  b.box(x,y-.53,mid,width,1.06,depth,"#595856");
  for(const s of [-1,1]) {
    b.box(x+s*(width-.42)/2,y+.032,mid,.17,.038,depth,"#d4c9aa");
    for(let i=1;i<depth;i+=2) b.box(x+s*(width/2+.18),y+.03,z0+i,.42,.27,1.97,i%4===1?"#b56330":plaster);
  }
}

function courtyard(b: Builder, {width:w, depth:d, seed,driveEnd}: ReturnType<typeof courtyardHomes>[number]) {
  const wall = ["#cb8b64","#dfc090","#c2ccc1","#dcb49e","#d0bd90","#dfdbbf"][seed%6];
  const trim = ["#28685c","#7e3a31","#40516c","#704b37"][Math.floor(seed/3)%4];
  const side = seed%2 ? 1 : -1, upper = seed%5 < 3;
  const front = d/2, drive = -side*w*.25;
  const roof = upper ? 8.8 : 4.9;
  // Solid plinth, open front court and a recessed upper room. No street walls
  // across driveways. The two dwelling volumes use separate roof clearances.
  b.box(0,-.47,3,w+3,1.35,d+10,"#aa9278");
  b.box(0,2.38,0,w,4.45,d,wall);
  b.box(0,4.73,0,w+.75,.34,d+.8,plaster);
  b.hit(0,0,w/2,d/2,5.85,"building","Courtyard house",0,-1.25);
  if(upper) {
    b.box(-drive,6.77,-1,w*.5,3.78,d-1,wall);
    b.box(-drive,8.77,-1,w*.53,.36,d-.32,plaster);
    b.pane(-drive,6.68,front-1.43,w*.31,2.46,.15,"#486779");
    for (const s of [-1,1]) b.box(-drive+s*w*.057,6.68,front-1.3,.1,2.44,.12,plaster);
    b.box(-drive,5.51,front+.05,w*.47,.92,.15,trim);
    b.box(-drive,6.04,front+.05,w*.49,.15,.32,plaster);
    // Partial brick screen and shade canopy above the recessed terrace.
    if (seed%3) {
      b.box(-drive,8.48,front-.25,w*.53,.27,2.86,trim);
      for(let i=-2;i<=2;i++) b.box(-drive+side*w*.18+i*.28,7.14,front,.11,2.43,.39,plaster);
    }
    b.hit(-drive,-1,w*.25,(d-1)/2,4.08,"building","Upper room",0,4.87);
  } else if(seed%3===0) {
    for (const s of [-1,1]) b.box(s*w*.235,6.1,0,w*.58,.38,d+1,trim,0,0,-s*.45);
  }
  if (upper || seed%3!==0) {
    b.cylinder(-drive,roof+.95,-2.8,2.18,1.86,2.18,"#526371");
    b.cylinder(-drive,roof+1.91,-2.8,2.3,.16,2.3,iron);
  }
  // Slatted carport shutter, sheltered front door, grilled sitting-room window.
  b.box(drive,1.98,front+.06,w*.4,3.6,.24,trim);
  for(let i=1;i<=5;i++)b.box(drive,.56+i*.53,front+.2,w*.38,.062,.08,iron);
  b.box(side*.7,1.82,front+.08,1.68,3.2,.24,timber);
  b.box(side*.7,3.64,front+.19,1.75,.32,.24,iron);
  b.box(side*1.24,1.8,front+.26,.1,.65,.13,plaster);
  b.box(side*.7,.26,front+.66,2.3,.31,1.26,plaster);
  b.box(-drive*1.36,2.28,front+.12,w*.22,2.03,.27,iron);
  const window = seed%4 ? b.pane : b.glow;
  window(-drive*1.36,2.28,front+.28,w*.2,1.78,.14,seed%4?"#527486":"#e6b16f");
  b.box(-drive*1.36,2.28,front+.39,.1,1.81,.12,iron);
  b.box(0,3.98,front+.88,w+.3,.3,2.33,trim);
  for(const s of [-1,1]) {
    b.box(s*(w/2+.95),.47,front+4,.3,2.28,8,wall);
    b.hit(s*(w/2+.95),front+4,.15,4,2.25,"rail","Garden wall",0,-.65);
    b.box(s*w*.51,2.06,front+1.66,.41,3.9,.41,plaster);
    b.pane(s*(w*.5+.06),2.3,-1,.16,1.86,3.3,"#34505b");
  }
  // Continue the driveway to its own surveyed road edge, including the
  // variable front garden setback. Pair the strips with a planted centre.
  const span=driveEnd-front;
  b.box(drive,-.37,front+span*.5,5.5,1.2,span,"#b8ab93");
  if (seed%3===2) b.box(drive,.245,front+span*.5,1.07,.04,span-2,"#6c824b");
  for (const s of [-1,1]) {
    const x=drive+s*2.92;
    b.box(x,.98,front+7.94,.56,2.3,.62,wall);
    b.box(x,2.16,front+7.94,.78,.23,.82,plaster);
    b.hit(x,front+7.94,.28,.31,2.22,"pole","Gatepost");
  }
  b.box(-drive,.24,front+4.8,w*.43,.15,5.66,seed%3 ? "#819057":"#a99170");
  const gate = seed%3 ? 1.58 : .87;
  b.box(-drive,gate*.5-.11,front+7.9,w*.48,gate,.36,wall);
  b.box(-drive,gate-.1,front+7.9,w*.49,.15,.48,plaster);
  b.hit(-drive,front+7.9,w*.24,.18,gate,"rail","Entrance wall",0,-.11);
  if (seed%3===0) {
    b.box(-drive,1.41,front+7.9,w*.46,.12,.15,trim);
    for(let i=-3;i<=3;i++) b.box(-drive+i*w*.06,1.1,front+7.9,.08,.66,.11,trim);
  }
  if (seed%4) b.tree(-drive,front+4.76,5.7+seed%5);
  else b.bike(-drive,front+4.4,.2,trim);
}

export function buildAllDestinations() {
  const signs: SignSpec[] = [];
  const colliders: ColliderSpec[] = [];
  const trunks: Plant[] = [], crowns: Plant[] = [];
  const cells = new Map<string, Batch>();
  function builder(d: {x:number; y:number; z:number; yaw:number}, destination?: WorldDestination) {
    const id = destination?.id ?? "garden-"+Math.floor(d.x/300)+","+Math.floor(d.z/300);
    let cell = cells.get(id);
    if (!cell) {
      cell = {id, hours: destination, parts:{solid:[], lit:[], glass:[], round:[], orb:[], canopy:[]}};
      cells.set(id,cell);
    }
    return makeBuilder(cell.parts, signs, colliders, trunks, crowns, d.x,d.y,d.z,d.yaw);
  }

  for (const d of WORLD_DESTINATIONS) {
    const b = builder(d,d);
    for(const drive of accessDrives[d.archetype]??[])access(b,...drive);
    const {w, d:depth, h} = destinationAprons[d.archetype];
    const apron = (color: string) => b.box(0,h-.6,0,w,1.2,depth,color);

    if (d.archetype === "cinema") {
      // GRAND KOHSAR HISTORIC CINEMA (Art-Deco curved marquee, towering neon blade sign, poster bays!)
      apron("#c6b9a2"); // Plaza paving
      b.box(0,.098,36,25,.238,16,"#bb9b82");
      for (const s of [-1,1]) {
        b.box(s*11,.26,36,.4,.15,16,"#ad6a43");
        b.tree(s*27,28,9.6);
        arcade(b,3.82*s,17.38,1,"#c58b4f");
        for(const x of [9,14]) {
          b.cylinder(x*s,1.27,27,.17,2,.17,"#cb9861");
          b.bulb(x*s,2.36,27,.4,.4,.4,"#ddb876");
        }
        b.box(s*11.5,1.91,27,5,.12,.1,"#b03139");
        for(const x of [7,12,16])b.glow(x*s,13,17.76,.13,11.4,.14,"#f7ab49");
      }
      for (let i=0;i<6;i++) {
        b.sign("blade-"+i,0,18.88-i*1.86,21.38,1.97,1.86,0,"KOHSAR"[i],undefined,"#8b1b30","#ffdd89","#8b1b30");
      }
      b.box(0, 11.5, -4, 46, 23, 34, "#2d3544"); // Grand auditorium shell
      b.box(0, 13.5, 13, 38, 27, 8, "#3e3748"); // Art-deco stepped facade
      b.box(0, 28, 12, 22, 5.5, 9, "#4e394b"); // Crown parapet
      // Vertical fluted pilasters & warm art-deco trim
      for (let i = -4; i <= 4; i++) {
        b.box(i * 4.2, 13.5, 17.2, 0.9, 25, 0.9, "#d6be96");
      }
      // Iconic projecting curved Art-Deco marquee canopy!
      b.box(0, 5.8, 20.5, 28, 2.2, 7.5, "#7d1f35");
      b.box(0, 7.1, 20.5, 29, 0.45, 8.2, "#ffd166");
      b.glow(0, 5.8, 24.3, 27.2, 1.5, 0.22, "#fff0bd"); // Marquee fascia glow
      for (let i = -6; i <= 6; i++) {
        b.glow(i * 2.1, 4.6, 22.8, 0.35, 0.22, 0.35, "#ffe494"); // Under-marquee chase bulbs
      }
      // Towering illuminated vertical blade sign ("KOHSAR")
      b.box(0, 20.3, 19.8, 3.2, 24.4, 2.4, "#6e1b30");
      b.glow(0, 20.3, 21.1, 2.4, 23.6, 0.3, "#ffcf5c");
      for (const y of [9,19,26]) b.box(0,y,17.82,1.61,.55,2.65,iron);
      b.glow(0, 33.2, 19.8, 2.1, 2.1, 2.1, "#ff6859"); // Rooftop art-deco beacon
      // Ticket booth & movie poster lightboxes
      b.box(0, 1.9, 19.2, 3.8, 3.4, 2.6, "#8c2c3c");
      b.pane(0, 2.2, 20.55, 2.8, 1.7, 0.14, "#85c7db");
      for (const sx of [-11, -6.8, 6.8, 11]) {
        b.box(sx, 2.5, 17.3, 2.4, 3.4, 0.35, "#232934");
        b.glow(sx, 2.5, 17.52, 2.0, 2.9, 0.12, sx < 0 ? "#ffb566" : "#7ad9ff");
        b.sign("poster-"+sx,sx,2.5,17.71,1.88,2.77,0,
          Math.abs(sx)<10?"SAFAR":"BASANT",undefined,sx<0?"#6c182d":"#173145","#fff7c0",sx<0?"#ffb35a":"#76e2dd");
      }
      // Velvet stanchions, outdoor planters & parked cinema bikes
      for (const sx of [-24, -18, 18, 24]) {
        b.box(sx, 0.7, 23, 2.4, 1.2, 2.4, "#8d7c68");
        b.box(sx, 1.6, 23, 2.1, 1.1, 2.1, "#3f6e49");
        b.hit(sx,23,1.2,1.2,1.3,"planter","Cinema planter");
      }
      b.bike(-27, 16, 0.4, "#c74838");
      b.bike(-29, 16, 0.2, "#35688f");
      b.sign("sig-cinema-m", 0, 5.8, 24.5, 22, 2.0, 0, "KOHSAR GRAND CINEMA", "NOW SHOWING · 7PM & 10PM", "#5c1426", "#ffe8a3", "#ffbd4a");
      b.hit(0,-4,23,17,23,"building","Grand Kohsar auditorium");
      b.hit(0,15,19,2,27,"building","Grand Kohsar entrance");
      b.hit(0,19.2,1.9,1.3,3.6,"counter","Ticket office");
    } else if (d.archetype === "hospital") {
      // NORTHSTAR GENERAL HOSPITAL CAMPUS (Terraced medical tower + Emergency Ambulance Bay!)
      apron("#cfd7dd"); // Clean campus apron
      // Emergency entrance and visitor walk run from the street to separate doors.
      b.box(-8,.13,54.55,17,.21,15.1,"#c4b59c");
      for (let i=0;i<8;i++) b.box(11.7+i*1.2,.36,43.4,.62,.04,3.36,"#f5f1df");
      for (const side of [-1,1]) {
        b.box(-8+side*9.62,.65,53.55,2.6,.91,11.82,"#acb9ba");
        b.box(-8+side*9.62,1.12,53.55,2.25,.6,11.44,"#456c3c");
        b.hit(-8+side*9.62,53.55,1.3,5.91,1.12,"planter","Clinic garden");
        for(const z of [50,57])b.tree(-8+side*9.62,z,4.2);
      }
      b.tree(-30,33,10);
      b.sign("emergency",16,6.11,15.34,12.6,1.62,0,"EMERGENCY   ·   24H",undefined,"#ae2827","#fff2cc","#e14f3e");
      for(const x of [-21,-15,-9,-3,3]) {
        b.box(x,13.6,27.39,.38,15.7,1.08,"#e1e0ce");
        for(const y of [10,14.5,19]) b.box(x+2.8,y,27.24,.15,2.4,.15,iron);
      }
      for(const y of [8.47,12.97,17.47,21.97])b.box(-8,y,27.24,34.7,.36,1.98,"#adc2c2");
      b.pane(6.05,13.25,27.35,5.73,17.4,.48,"#296b79");
      b.glow(6.05,15,27.66,3.89,1.28,.19,"#ee513b");
      b.glow(6.05,15,27.66,1.28,3.89,.19,"#ee513b");
      b.box(-8, 11, 0, 34, 22, 54, "#e6ecf0"); // Main clinical tower
      b.box(-8, 24.5, -8, 24, 6, 30, "#dce5eb"); // Upper surgical wing
      // Continuous horizontal glass curtain ribbons
      for (const y of [5.5, 10, 14.5, 19]) {
        b.pane(-8, y, 27.1, 31, 2.4, 0.16, "#5b8fa8");
        b.pane(9.1, y, 0, 0.16, 2.4, 50, "#5b8fa8");
      }
      // Iconic Red Medical Cross on tower facade & rooftop H-pad
      b.glow(9.4, 18.5, 0, 0.4, 4.8, 1.4, "#e63946");
      b.glow(9.4, 18.5, 0, 0.4, 1.4, 4.8, "#e63946");
      b.box(-8, 27.7, -8, 14, 0.25, 14, "#4b5563");
      b.glow(-8, 27.9, -8, 8, 0.12, 8, "#fbbf24");
      // Cantilevered EMERGENCY drive-through ambulance canopy!
      b.box(16, 5.4, 4, 14, 1.2, 22, "#f1f5f9");
      b.box(16, 6.2, 4, 14.4, 0.55, 22.4, "#d62828");
      for (const pz of [-5.5, 13.5]) {
        b.box(22.2, 2.7, pz, 0.85, 5.4, 0.85, "#cbd5e1");
        b.hit(22.2,pz,.425,.425,5.4,"pole","Ambulance bay column");
      }
      // Ambulance bay driveway markings + parked emergency ambulance
      b.box(16, 0.27, 4, 11, 0.086, 20, "#595856");
      b.box(16, 1.5, 4, 3.0, 2.2, 6.6, "#f8fafc"); // Parked ambulance hull
      b.box(16, 1.4, 4, 3.08, 0.45, 6.65, "#dc2626");
      b.glow(16, 2.75, 5.8, 1.6, 0.26, 0.45, "#ef4444");
      b.pane(16,1.94,7.35,2.74,1.02,.12,"#243948");
      b.box(16,.69,7.42,3.19,.42,.36,iron);
      for(const s of [-1,1]) {
        b.glow(16+s*1.16,1.05,7.37,.42,.21,.14,"#f9e3c6");
        for(const dz of [1.93,6.08])b.cylinder(16+s*1.43,.8,dz,.99,.5,.99,iron,0,0,Math.PI/2);
      }
      b.hit(16,4,1.55,3.42,2.8,"counter","Ambulance");
      // Pharmacy annex & landscaped patient courtyard
      b.box(-8, 3.2, 34, 22, 6.4, 12, "#d8e6e2");
      arcade(b,-8,40,7,"#d1dce1");
      b.box(-8,4.4,41,23.9,.39,4.96,"#287d80");
      b.sign("hospital-main",-8,5.74,40.21,21.64,2.22,0,"NORTHSTAR GENERAL HOSPITAL","OUTPATIENTS   ·   PHARMACY","#165863","#f7fdff","#3d8481");
      for(const s of [-1,1]) {
        b.cylinder(-8+10.7*s,2.26,42.75,.69,4.16,.69,"#ede7e1");
        b.hit(-8+10.7*s,42.75,.34,.34,4.32,"pole","Clinic portico");
      }
      b.glow(3.2, 5.2, 34, 0.3, 1.4, 6, "#34d399");
      b.tree(20, -28, 8, "#3e704c");
      b.tree(20, 28, 8, "#3e704c");
      b.bistroTable(18, -16);
      b.bistroTable(31, 22);
      b.sign("sig-hosp", 23.2, 6.0, 4, 16, 2.1, Math.PI / 2, "NORTHSTAR HOSPITAL", "24H EMERGENCY · TRAUMA", "#b91c1c", "#ffffff", "#fca5a5");
      b.hit(-8,0,17,27,22,"building","Northstar General Hospital");
      b.hit(-8,-8,12,15,5.5,"building","Surgery block",0,22);
      b.hit(-8,34,11,6,6.4,"building","Outpatient pharmacy");
    } else if (d.archetype === "markaz") {
      // JINNAH SECTOR MARKAZ PLAZA (Islamabad-inspired U-shaped neighborhood commercial hub!)
      apron("#cfc5b4"); // Paved central court
      // North end of the arcade is open to the main access road.
      b.box(24,.215,0,21,.11,13,"#3b434f");
      // Central Markaz parking court with crisp bay dividers
      b.box(10, 0.22, 0, 28, 0.08, 44, "#3b434f");
      for (let z = -18; z <= 18; z += 6) {
        b.box(10, 0.28, z, 11, 0.04, 0.2, "#e5e7eb");
      }
      // U-shaped 2-story Markaz retail blocks: Bakery, Pharmacy, Bookstore, Chai & Tandoor
      const shops: Array<[number, number, number, number, string, string, string]> = [
        [-16, -24, 18, 20, "#d7c3a8", "#a64034", "#ffdb78"], // Shalimar Bakery
        [-16, 0, 18, 22, "#cfe0da", "#1d6e5c", "#8affd1"], // Crescent Pharmacy
        [-16, 24, 18, 20, "#d9ccbc", "#26545a", "#f2bd74"], // Khyber Books
        [4, -36, 36, 14, "#d8bfa4", "#993c28", "#ffb859"], // Margalla Chai & Tandoor
        [4, 36, 36, 14, "#cbd4db", "#1b3a5c", "#5be3ff"], // Sadaf Electronics & Mart
      ];
      for (const [sx, sz, sw, sd, wall, awning, neon] of shops) {
        b.box(sx, 4.4, sz, sw, 8.8, sd, wall);
        b.box(sx, 9.0, sz, sw + 0.8, 0.55, sd + 0.8, "#524a42");
        b.pane(sx + (sw < 20 ? sw * 0.5 + 0.08 : 0), 2.1, sz + (sw >= 20 ? (sz < 0 ? sd * 0.5 + 0.08 : -sd * 0.5 - 0.08) : 0), sw < 20 ? 0.14 : sw * 0.72, 2.8, sw < 20 ? sd * 0.72 : 0.14, "#244354");
        b.box(sx + (sw < 20 ? sw * 0.5 + 1.4 : 0), 3.9, sz + (sw >= 20 ? (sz < 0 ? sd * 0.5 + 1.4 : -sd * 0.5 - 1.4) : 0), sw < 20 ? 2.8 : sw * 0.84, 0.35, sw < 20 ? sd * 0.84 : 2.8, awning);
        b.glow(sx + (sw < 20 ? sw * 0.5 + 0.3 : 0), 4.7, sz + (sw >= 20 ? (sz < 0 ? sd * 0.5 + 0.3 : -sd * 0.5 - 0.3) : 0), sw < 20 ? 0.22 : sw * 0.65, 0.85, sw < 20 ? sd * 0.65 : 0.22, neon);
      }
      // Outdoor chai tables, shade umbrellas, parked bicycles, shopping carts & delivery boxes
      for (const tz of [-16, -6, 6, 16]) {
        b.bistroTable(-3.5, tz, tz % 12 === 0 ? "#c95b38" : "#2f7a64");
      }
      b.bike(-5, -26, 0.2, "#d15836");
      b.bike(-5, -24, -0.1, "#376d8c");
      // Shopping cart corral & rear delivery crates + dumpster
      b.box(22, 0.9, -24, 3.2, 1.2, 2.2, "#9ca3af");
      b.box(-27, 0.8, -10, 1.8, 1.4, 2.4, "#2e5e4e"); // Waste container
      b.box(-27, 0.65, -5, 1.3, 1.1, 1.3, "#b07d4f"); // Delivery boxes
      b.box(-27, 0.55, -3.2, 1.1, 0.9, 1.1, "#9a6b40");
      b.tree(24, 26, 8, "#47784c");
      b.sign("sig-markaz", 24, 5.2, 0, 14, 2.1, Math.PI / 2, "JINNAH MARKAZ", "BAKERY · PHARMACY · BOOKS · CHAI", "#1e3a4c", "#ffe6a3", "#e6a947");
      b.hit(-16, 0, 10, 34, 9, "building", "Jinnah Markaz West");
      b.hit(4, -36, 18, 7.5, 9, "building", "Jinnah Markaz North");
      b.hit(4, 36, 18, 7.5, 9, "building", "Jinnah Markaz South");
    } else if (d.archetype === "bazaar") {
      // OLD TOWN ANARKALI BAZAAR (Vibrant overhead textile canopies & hanging lantern garlands along Prospect Row!)
      const canopyColors = ["#c84630", "#d9822b", "#2a7b6f", "#a63a50", "#d4a638", "#35668c"];
      // High overhead bazaar fabric banners spanning above Prospect streets (y = 7.4m — full truck/bus clearance!)
      for (let i = 0; i < 6; i++) {
        const dz = -78 + i * 31;
        if (Math.abs(dz) < 28) continue; // Keep Anarkali Roundabout clear
        b.box(0, 7.6, dz, 19, 0.14, 4.2, canopyColors[i % canopyColors.length]!, 0.08, 0, 0.04);
        for (let l = -3; l <= 3; l++) {
          b.glow(l * 2.5, 6.8, dz, 0.45, 0.62, 0.45, l % 2 ? "#ffd166" : "#ff875c");
        }
      }
      for (let i = 0; i < 6; i++) {
        const dx = -78 + i * 31;
        if (Math.abs(dx) < 28) continue;
        b.box(dx, 7.6, 0, 4.2, 0.14, 19, canopyColors[(i + 2) % canopyColors.length]!, 0, 0, 0.08);
        for (let l = -3; l <= 3; l++) {
          b.glow(dx, 6.8, l * 2.5, 0.45, 0.62, 0.45, l % 2 ? "#ffe38f" : "#ff9b71");
        }
      }
      // Colorful bazaar spice & textile stalls tucked cleanly inside the 4 civic corners (outside the 23m roundabout)
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cx = sx * 36;
          const cz = sz * 32;
          b.box(cx, 1.4, cz, 5.2, 2.6, 3.6, "#8c4a32");
          b.hit(cx,cz,2.6,1.8,2.7,"counter","Bazaar stall");
          b.box(cx, 3.1, cz, 6.0, 0.35, 4.4, canopyColors[(sx + sz + 4) % canopyColors.length]!);
          b.glow(cx, 2.5, cz, 3.6, 0.35, 2.2, "#ffd98a");
          b.box(cx + sx * 3.5, 0.65, cz, 1.4, 0.85, 1.4, "#d48c3b"); // Spice baskets
        }
      }
      b.sign("sig-bazaar", 0, 8.6, 36, 16, 1.9, 0, "ANARKALI BAZAAR", "SPICES · TEXTILES · STREET FOOD", "#6e222e", "#ffe59c", "#f5a642");
    } else if (d.archetype === "night_market") {
      // SAFFRON NIGHT FOOD MARKET (6 glowing food trucks + overhead Edison string lights + dining plaza!)
      apron("#353d49"); // Stone courtyard
      b.box(0, 0.22, 0, 26, 0.08, 46, "#b8a993"); // Central pedestrian dining lane
      const truckColors = ["#c84b31", "#2b7a78", "#d98c2b", "#455a8c", "#9e3b5c", "#4d7c43"];
      // 3 food trucks on west, 3 on east facing the central dining avenue!
      for (let i = 0; i < 6; i++) {
        const side = i < 3 ? -1 : 1;
        const tz = -15 + (i % 3) * 15;
        const tx = side * 20;
        b.box(tx, 1.9, tz, 4.4, 3.2, 8.6, truckColors[i]!);
        b.hit(tx,tz,2.2,4.3,3.75,"counter","Market van");
        b.hit(tx-side*2.54,tz,.34,2.5,1.21,"counter","Market counter");
        for(const s of [-1,1]) for(const dz of [-2.85,2.85])
          b.cylinder(tx+s*2.18,.91,tz+dz,1.3,.52,1.3,iron,0,0,Math.PI/2);
        b.box(tx, 3.6, tz, 4.6, 0.3, 8.8, "#f3ebd9");
        // Open serving hatch & warm glowing kitchen interior!
        b.box(tx - side * 2.8, 3.25, tz, 2.2, 0.16, 5.2, truckColors[i]!, 0, 0, side * 0.25);
        b.glow(tx - side * 2.25, 2.1, tz, 0.22, 1.45, 4.8, "#ffe296");
        // Counter shelf & chalkboard menu
        b.box(tx - side * 2.5, 1.15, tz, 0.75, 0.14, 5.0, "#7c4b30");
        b.box(tx - side * 3.8, 1.2, tz + 4.8, 0.35, 1.5, 0.9, "#1c2229");
      }
      // Overhead Edison festoon string lights crisscrossing the entire dining lane!
      for (const lz of [-20, -10, 0, 10, 20]) {
        b.box(-14, 3.6, lz, 0.22, 7.2, 0.22, "#2f3640");
        b.box(14, 3.6, lz, 0.22, 7.2, 0.22, "#2f3640");
        b.box(0, 6.6, lz, 28, 0.08, 0.08, "#22272e");
        for (let lx = -11; lx <= 11; lx += 2.75) {
          b.glow(lx, 6.2 + (lx * lx) * 0.004, lz, 0.34, 0.34, 0.34, "#ffdf85");
        }
      }
      // Busy communal dining tables down the center
      for (const tz of [-16, -8, 0, 8, 16]) {
        b.bistroTable(-4.5, tz);
        b.bistroTable(4.5, tz);
      }
      b.sign("sig-night", 0, 6.4, 26, 18, 2.1, 0, "SAFFRON NIGHT MARKET", "KARAHI · KEBAB · CHAI · 5PM–2AM", "#4a1b2b", "#ffdf85", "#f59e0b");
      b.box(0,.065,36.5,23,.3,15.2,"#b8a993");
    } else if (d.archetype === "construction") {
      // MARGALLA HEIGHTS ACTIVE CONSTRUCTION ZONE (Exposed steel/concrete frame, scaffolding, excavator, site office!)
      apron("#8a7c69"); // Graded gravel/dirt site pad
      // Temporary corrugated site fencing & orange/white roadwork barricades
      for (let x = -38; x <= 38; x += 6) {
        for (const s of [-1,1]) {
          if(s===1 && Math.abs(x-17)<6) continue;
          b.box(x, 1.0, s*31, 5.2, 1.8, 0.25, (x+38)%12===0 ? "#d97706" : "#4b5563");
          b.box(x, 1.59, s*31.16, 4.97, .23, .12, "#f6ecd2");
          b.hit(x,31*s,2.6,.125,1.9,"rail","Site hoarding");
        }
      }
      for (const x of [-7,7]) b.box(x,1.92,31.28,.18,3.84,.16,iron);
      // Multi-story exposed concrete slabs + steel columns (in-progress structure!)
      for (let fl = 0; fl < 5; fl++) {
        const y = 0.4 + fl * 4.4;
        b.box(-4, y, -4, 34, 0.65, 24, "#9ca3af"); // Concrete floor slab
        for (const cx of [-19, -9, 1, 11]) {
          for (const cz of [-14, -4, 6]) {
            b.box(cx, y + 2.2, cz, 0.9, 4.4, 0.9, "#6b7280");
          }
        }
        // Exposed rebar & partial brick infill on lower 2 floors
        if (fl < 2) {
          b.box(-19, y + 2.1, -4, 0.55, 3.8, 18, "#9c523b");
          b.box(-4, y + 2.1, -14, 28, 3.8, 0.55, "#9c523b");
        }
      }
      // Steel scaffolding & safety netting along front face
      for (let x = -18; x <= 10; x += 4.5) {
        b.box(x, 9.5, 9.5, 0.2, 19, 0.2, "#cbd5e1");
      }
      for (const y of [4.8, 9.2, 13.6, 18]) {
        b.box(-4, y, 9.2, 30, 0.22, 1.4, "#b88746");
      }
      // Tower crane mast base (rotating jib animated separately in LivingDestinations!)
      b.box(22, 19, -8, 2.4, 38, 2.4, "#e6a817");
      b.box(22, 0.9, -8, 6.2, 1.8, 6.2, "#6b7280"); // Concrete ballast
      // Yellow excavator & material stacks (steel pipes, lumber, palletized bricks)
      b.box(24, 1.2, 14, 4.2, 1.2, 6.2, "#2c3138"); // Tracks
      b.box(24, 2.7, 13, 3.6, 2.2, 4.6, "#eab308"); // Cab & boom
      b.box(24, 4.4, 18, 0.7, 0.7, 5.4, "#ca8a04", -0.5);
      b.box(-28, 1.1, 16, 4.6, 2.2, 3.8, "#a64b35"); // Brick pallets
      b.box(-20, 0.7, 18, 6.5, 1.2, 2.4, "#c89d66"); // Stacked timber
      // Portable site office container + warning beacon
      b.box(-28, 1.7, -14, 4.2, 3.2, 10.5, "#dbe4eb");
      b.box(-28, 3.4, -14, 4.4, 0.3, 10.8, "#1d4ed8");
      b.glow(-25.8, 2.1, -14, 0.16, 1.1, 2.4, "#ffe7a3");
      b.sign("sig-const", 0, 3.4, 31.6, 16, 2.0, 0, "CAUTION · CONSTRUCTION", "MARGALLA HEIGHTS PHASE II", "#d97706", "#111827", "#fef08a");
      // The front side of the exposed floor remains open between the columns.
      for(const cx of [-19,-9,1,11]) for(const cz of [-14,-4,6])
        b.hit(cx,cz,.45,.45,18.4,"pole","Concrete pier");
      for (let x=-18; x<=10; x+=4.5)b.hit(x,9.5,.1,.1,19,"pole","Scaffold");
      b.hit(-19,-4,.28,9,8.4,"building","Infill wall");
      b.hit(-4,-14,14,.28,8.4,"building","Infill wall");
      b.hit(-4,-4,17,12,14.1,"building","Upper slabs",0,4.475);
      b.hit(22,-8,1.2,1.2,38,"building","Tower crane");
      b.hit(22,-8,3.1,3.1,1.8,"building","Crane ballast");
      b.hit(-28,16,2.3,1.9,2.2,"counter","Brick pallet");
      b.hit(-20,18,3.25,1.2,1.3,"counter","Timber");
      b.hit(24,14,2.1,3.1,3.8,"counter","Excavator");
      b.hit(-28,-14,2.1,5.25,3.5,"building","Site Office");
    } else if (d.archetype === "workshop") {
      // AL-NOOR HISTORIC AUTO WORKSHOP (Open brick bays, hydraulic lift, stacked tires, luminous signage!)
      apron("#595e66"); // Concrete forecourt
      // A continuous brick lintel and only three full-height walls. The three
      // lift bays share the actual clearance of their four masonry piers.
      b.box(0, 8.5, -10, 42, 3.8, 22, "#7f3c2d");
      b.hit(0,-10,21,11,4.37,"building","Workshop lintel",0,6.6);
      b.box(0,3.3,-20.5,42,6.6,1,"#664938");
      b.hit(0,-20.5,21,.5,6.6,"building","Workshop back wall");
      for(const s of [-1,1]){
        b.box(20.5*s,3.3,-10,1,6.6,22,"#7f3c2d");
        b.hit(20.5*s,-10,.5,11,6.6,"building","Workshop return");
        for(const x of [6,18.5]){
          const width=x===6?3.4:4.8;
          b.box(s*x,3.3,.45,width,6.6,1.1,"#a55639");
          b.hit(s*x,.45,width/2,.55,6.6,"building","Workshop pier");
          b.box(s*x,1.12,1.04,width,1.78,.18,"#433f39");
        }
      }
      b.box(0, 10.6, -10, 43.2, 0.75, 23, "#3b424c"); // Sawtooth industrial roof cap
      // 3 wide open service bays + interior hydraulic lift & diagnostic light
      for (const bx of [-12, 0, 12]) {
        b.box(bx, 6.13, 1.2, 8.6, .96, 0.5, "#1f252d");
        b.glow(bx, 5.8, 1.4, 7.6, 0.35, 0.35, "#fff2c6");
        b.box(bx,1.15,-18.5,7,2,2.8,"#b2482e");
        b.hit(bx,-18.5,3.5,1.4,2.15,"counter","Mechanic bench");
        for(const s of [-1,1]) {
          b.box(bx+s*3.14,2.56,-8,.42,4.75,.54,"#2563eb");
          b.hit(bx+s*3.14,-8,.21,.27,4.93,"pole","Hydraulic lift");
          b.box(bx+s*2.89,.3,-3,.18,.035,25,"#ffba42");
          b.glow(bx+s*2.74,6.58,-10,.21,.18,15,"#fff8db");
        }
      }
      // Car Wash gantry arch on the east bay
      b.box(24, 5, 10, 9.5, 0.9, 6.5, "#1e4b6b");
      for(const x of [19.5,28.5]){
        b.box(x, 2.5, 10, 0.65, 5, 6.2, "#2c6891");
        b.hit(x,10,.325,3.1,5,"pole","Wash gantry");
      }
      b.glow(24, 5, 13.4, 7.5, 0.5, 0.16, "#7ae2ff");
      // Stacked tires, oil drums, tools & service bay stripes
      for (let k = 0; k < 4; k++) {
        b.box(-24, 0.35 + k * 0.55, 12, 1.2, 0.48, 1.2, "#1c2026");
      }
      b.box(-21, 0.75, 12, 0.9, 1.3, 0.9, "#c93b2b"); // Red oil drum
      b.box(-19.5, 0.75, 12, 0.9, 1.3, 0.9, "#2563eb"); // Blue oil drum
      b.sign("sig-work", 0, 8.6, 1.4, 22, 2.2, 0, "AL-NOOR AUTO WORKS", "COACHWORK · TUNING · CAR WASH", "#2a2e36", "#ffbe55", "#e08b36");
      b.hit(-24,12,.6,.6,2.24,"counter","Tyre stack");
      for(const x of [-21,-19.5])b.hit(x,12,.45,.45,1.4,"counter","Oil drum");
    } else if (d.archetype === "civic_precinct") {
      // EXCHANGE CIVIC PRECINCT (Police Station + Fire Station + Public Library!)
      apron("#c6bfb0");
      arcade(b,-22,5,5,"#b1b6be");
      b.box(0,.08,24.6,14,.41,39.3,"#ad9278");
      // West wing: Police Station with blue beacon & cruiser bay
      b.box(-22, 5.5, -6, 22, 11, 22, "#d8dde3");
      b.box(-22, 11.2, -6, 22.8, 0.6, 22.8, "#1e3a5f");
      b.glow(-22, 7.6, 5.3, 12, 0.8, 0.2, "#38bdf8");
      // Center: Sunlit Public Library with colonnade steps
      b.box(0, 6.8, -8, 18, 13.6, 24, "#dfd2bc");
      for (let i = -3; i <= 3; i++) {
        b.box(i * 2.4, 5.5, 4.4, 0.75, 10.5, 0.75, "#ede3d2");
      }
      // East wing: Fire Station with twin crimson apparatus bay doors!
      b.box(22, 5.2, -6, 22, 10.4, 22, "#9c3329");
      b.box(22, 10.6, -6, 22.8, 0.6, 22.8, "#d9ccb8");
      for (const fx of [17, 27]) {
        b.box(fx, 2.6, 5.2, 6.2, 5.0, 0.4, "#c92a2a");
        b.pane(fx, 3.6, 5.45, 5.2, 1.3, 0.12, "#dbeafe");
      }
      b.sign("sig-pol", -22, 9.2, 5.4, 13, 1.6, 0, "NORTHSTAR POLICE", "EXCHANGE PRECINCT", "#1e3a5f", "#e0f2fe", "#38bdf8");
      b.sign("sig-fire", 22, 8.6, 5.4, 13, 1.6, 0, "FIRE STATION 04", "EMERGENCY RESPONSE", "#7f1d1d", "#fef2f2", "#f87171");
      b.hit(-22, -6, 11.5, 11.5, 12, "building", "Police Precinct");
      b.hit(0, -8, 9.5, 12.5, 14, "building", "Public Library");
      b.hit(22, -6, 11.5, 11.5, 11, "building", "Fire Station");
    } else if (d.archetype === "petrol") {
      // MARGALLA FOOTHILL PETROL & SERVICE OASIS (Glowing cantilevered canopy, pumps, price totem, mart!)
      apron("#464d59"); // Concrete service apron
      // Split entry and exit flare toward the bend in the Corniche.
      for(const s of [-1,1]) {
        b.box(s*14.8,.09,19,8,.54,1.4,"#d2c4ac");
        b.hit(s*14.8,19,4,.7,.37,"planter","Filling station divider");
        for(const k of [-2.3,0,2.3]) b.box(s*14.8+k,.84,19,2.24,1.32,1.22,"#497746");
      }
      b.tree(-17,-10,8.8);
      b.tree(20.5,12,9.4);
      // Cantilevered Petrol Station Canopy
      b.box(-4, 5.8, 2, 22, 1.3, 14, "#f4f4f0");
      b.box(-4, 6.2, 2, 22.4, 0.55, 14.4, "#d94326"); // Red/amber station fascia band
      b.glow(-4, 5.1, 2, 18, 0.18, 10, "#fff4d1"); // Bright under-canopy LED soffit!
      // 4 fuel pump islands with nozzles & concrete bollards
      for (const px of [-9, 1]) {
        b.box(px, 2.9, 2, 0.85, 5.8, 0.85, "#d8dee6"); // Canopy column
        b.hit(px,2,.425,.425,5.8,"pole","Fuel canopy support");
        for (const pz of [-2.4, 6.4]) {
          b.box(px, 0.22, pz, 1.6, 0.32, 3.8, "#cbd5e1");
          b.box(px, 1.25, pz, 0.95, 1.85, 1.25, "#e63946");
          b.glow(px, 1.6, pz + 0.65, 0.68, 0.52, 0.1, "#9ef0ff"); // Digital pump readout
          b.hit(px,pz,.8,1.9,.38,"planter","Pump island");
          b.hit(px,pz,.475,.625,2.18,"counter","Fuel pump");
          for(const s of [-1,1]){
            b.cylinder(px,.78,pz+s*1.49,.26,1.03,.26,"#f5b337");
            b.box(px+s*.59,1.26,pz,.13,1.24,.14,iron);
            b.box(px+s*.51,1.92,pz,.37,.34,.23,"#29534d");
          }
        }
      }
      // Convenience Mart & Highway Chai Shop behind canopy
      b.box(14.5, 2.6, -4, 11, 5.2, 18, "#e2d7c3");
      b.box(14.5, 5.4, -4, 11.8, 0.5, 18.8, "#225750");
      b.pane(8.9, 2.1, -4, 0.16, 2.8, 12, "#7ab4c7");
      b.glow(8.8, 4.4, -4, 0.2, 0.75, 10, "#ffcf5c");
      arcade(b,14.5,5,3,"#e7dcc8");
      b.sign("fuel-mart",14.5,4.68,5.16,9.68,.88,0,"MARGALLA MART",undefined,"#225750","#ffefa6","#24705d");
      // Tall illuminated highway fuel price totem!
      b.box(-18, 5.4, 12, 2.8, 10.8, 1.1, "#1e3a4c");
      b.glow(-18, 7.6, 12.6, 2.3, 2.2, 0.18, "#ff5c47");
      b.glow(-18, 4.8, 12.6, 2.1, 2.4, 0.18, "#a7f3d0");
      b.sign("fuel-price",-18,4.79,12.74,2.07,2.29,0,"24H",undefined,"#225750","#fbdf91","#fdf4de");
      b.bistroTable(12, 10, "#d96b38");
      b.sign("sig-petrol", -4, 6.2, 9.4, 15, 1.7, 0, "NORTHSTAR PETROL", "24H FUEL · WASH · CHAI MART", "#b91c1c", "#fef08a", "#fbbf24");
      b.hit(14.5, -4, 5.5, 9, 5.65, "building", "Petrol Mart");
      b.hit(-18, 12, 1.6, 1.0, 11, "pole", "Fuel Price Totem");
    } else if (d.archetype === "village") {
      // CHINAR VALLEY VILLAGE & ROADSIDE BAZAAR (Pakistani foothill settlement + mosque minaret + dhaba + farm!)
      apron("#a8987e"); // Packed earth village square
      // Ramp to the higher dirt-track shoulder. The road-edge rise was
      // surveyed at the farm fork, measured in the courtyard's local frame.
      b.box(2.5,-.1,39.8,10.2,1.28,18.1,"#ad926d",-.042);
      b.box(2.5,.13,21,9,.091,19.8,"#bfa988");
      b.tree(-31,17,8.9,"#508352");
      b.tree(-14,29,7.25,"#739043");
      // Terraced mud-plaster & stone village homes with rooftop parapets & laundry lines
      const homes: Array<[number, number, number, number, number, string]> = [
        [-22, -16, 12, 5.2, 10, "#d9c2a3"],
        [-8, -22, 14, 6.0, 11, "#cfb18e"],
        [10, -18, 13, 4.8, 10, "#e2cfb2"],
        [24, -10, 12, 5.4, 12, "#cbb08c"],
        [22, 12, 14, 5.0, 10, "#d7bfa0"],
        [-20, 14, 12, 4.8, 10, "#c8a983"],
      ];
      for (const [hx, hz, hw, hh, hd, col] of homes) {
        b.box(hx, hh * 0.5, hz, hw, hh, hd, col);
        b.box(hx, hh + 0.35, hz, hw + 0.4, 0.7, hd + 0.4, "#b2916c"); // Rooftop parapet
        b.box(hx, 1.6, hz + hd * 0.5 + 0.1, 1.5, 2.7, 0.2, "#593828"); // Carved wooden door
        b.glow(hx - hw * 0.25, hh * 0.55, hz + hd * 0.5 + 0.12, 1.3, 1.3, 0.14, "#ffd98a");
        const face=hz+hd*.5;
        b.box(hx,hh+.82,hz,hw+1.45,.24,hd+1.42,"#ddc297");
        b.box(hx,3.37,face+.59,hw*.84,.19,1.49,"#715035");
        b.box(hx,3.12,face+.71,hw*.83,.26,1.44,"#9c6037");
        b.box(hx,.27,face+.43,2.59,.38,1.04,"#bb9367");
        b.box(hx+hw*.25,2.14,face+.12,2.32,2.51,.14,"#6b4d3a");
        for(const s of [-1,1]) {
          b.pane(hx+hw*.25+s*.5,2.14,face+.24,.85,2.18,.15,"#355356");
          b.box(hx+s*hw*.38,1.77,face+1.05,.21,3.08,.21,timber);
          for(const offset of [-.22,.22]){
            b.box(hx+s*(hw/2+.07),2.35,hz+offset*hd,.2,2.2,2.58,"#724f3a");
            b.pane(hx+s*(hw/2+.18),2.38,hz+offset*hd,.14,1.8,2.23,"#3b5759");
            b.box(hx+s*(hw/2+.29),2.38,hz+offset*hd,.09,1.84,.14,timber);
          }
        }
        if(hz<0){
          b.cylinder(hx-2,hh+1.8,hz,2.15,1.84,2.15,"#436875");
          b.cylinder(hx-2,hh+2.74,hz,2.24,.19,2.24,iron);
        }
        b.hit(hx, hz, hw*.5, hd*.5, hh+.95, "building", "Village House");
      }
      // Octagonal drum, plaster dome and gallery over the main prayer hall.
      b.box(0, 3.6, -4, 12, 7.2, 11, "#efe9dc");
      b.box(0,7.35,-4,12.66,.45,11.61,"#40736b");
      b.cylinder(0,8.18,-4,8.83,1.3,8.83,"#ece3c5");
      b.bulb(0,8.15,-4,8.35,8.15,8.35,"#eeeade");
      b.cylinder(0,12.76,-4,.23,1.57,.23,"#b1863f");
      for(const x of [-3.6,0,3.6]) {
        b.box(x,2.19,1.64,2.47,4.24,.29,"#225a54");
        b.bulb(x,4.24,1.65,2.47,2.46,.27,"#225a54");
      }
      b.cylinder(6.8,9.5,.8,2.03,19,2.03,"#f3eee3");
      b.cylinder(6.8,16,.8,3.7,.53,3.7,"#387863");
      b.cylinder(6.8,16.5,.8,3.38,.54,3.38,"#ded0b9");
      b.cylinder(6.8,18.1,.8,1.89,2.7,1.89,"#28514d");
      b.bulb(6.8,19.43,.8,2.76,2.75,2.76,"#2c7a6b");
      b.cylinder(6.8,21,.8,.12,1.17,.12,"#ab8139");
      b.glow(6.8, 18.2, 0.8, 2.15, 0.65, 2.15, "#ffe49e");
      b.hit(0,-4,6,5.5,12.35,"building","Chinar Village Mosque");
      b.hit(6.8,.8,1.05,1.05,21,"building","Minaret");
      // Vibrant Roadside Chai Dhaba & Fruit Stalls with charpoys & hanging bulbs
      b.box(-6, 1.7, 16, 12, 3.4, 6.5, "#8f3c26");
      b.box(-6, 3.6, 18.5, 13.5, 0.3, 10, "#2b6e5c"); // Shaded reed canopy
      b.glow(-6, 2.9, 19.5, 10, 0.35, 0.35, "#ffdd82");
      b.pane(-6,1.94,19.32,9,1.66,.12,"#315f61");
      b.box(-6,1.17,19.66,10.5,.25,.96,timber);
      b.hit(-6,16,6,3.25,3.4,"counter","Village dhaba");
      for(const x of [-12.23,.23])b.box(x,1.86,22.8,.22,3.53,.22,"#724c36");
      b.bistroTable(-9, 22);
      b.bistroTable(-3, 22);
      // Colorful laundry line strung between village rooftops + parked red tractor + hay bales
      b.box(-15, 6.4, -19, 11, 0.06, 0.06, "#444");
      for (let i = 0; i < 4; i++) {
        b.box(-19 + i * 2.5, 5.7, -19, 1.2, 1.2, 0.14, ["#d9534f", "#f0ad4e", "#5bc0de", "#f5f5f5"][i]!);
      }
      b.box(14, 1.3, 18, 2.6, 2.0, 4.2, "#b91c1c"); // Village tractor
      b.box(14,2.89,17,2.07,1.75,1.81,"#3f5155");
      b.box(14,3.79,17,2.43,.23,2.14,"#c32421");
      for(const s of [-1,1]) {
        b.cylinder(14+s*1.29,1.24,16.57,2.28,.64,2.28,iron,0,0,Math.PI/2);
        b.cylinder(14+s*1.58,1.24,16.57,1.26,.12,1.26,plaster,0,0,Math.PI/2);
        b.cylinder(14+s*1.26,.88,19.56,1.51,.51,1.51,iron,0,0,Math.PI/2);
      }
      b.hit(14,18,1.52,2.18,3.79,"counter","Village tractor");
      b.box(19, 0.9, 18, 2.2, 1.6, 2.2, "#c8a355"); // Hay bale
      b.tree(16, -6, 8.5, "#487344");
      b.tree(15, 4, 8.0, "#598047");
      b.sign("sig-vil", -6, 4.3, 23.4, 13, 1.6, 0, "CHINAR VALLEY DHABA", "FRESH CHAI · PARATHA · ORCHARD FRUIT", "#7c2d12", "#fef08a", "#f59e0b");
    } else if (d.archetype === "school") {
      apron("#bfaa83");
      b.box(0,4.63,-12,34,9.26,12,"#d79762");
      b.hit(0,-12,17,6,9.76,"building","Primary school");
      for (const y of [2.25,6.92]) {
        b.box(0,y+2.31,-10.6,35.5,.47,15.4,plaster);
        for (let i=-3;i<=3;i++) {
          b.pane(4.7*i,y,-5.9,3,2.28,.23,"#205556");
          b.box(4.7*i,y,-5.75,.13,2.29,.14,timber);
        }
        for (let x=-16.45;x<17;x+=4.7) {
          b.box(x,y,-3.44,.47,4.6,.5,plaster);
          if (y<3) b.hit(x,-3.44,.235,.25,9.4,"pole","Verandah column");
        }
      }
      b.box(0,5.25,-3.38,33.5,1.13,.25,"#447265");
      b.box(0,-.12,30.8,11.5,.52,16,"#a38e71");
      for (const s of [-1,1]){
        b.box(5.85*s,1.43,20,.82,2.84,.9,"#ba6c49");
        b.box(5.85*s,2.91,20,1.14,.18,1.13,plaster);
        b.hit(5.85*s,20,.41,.45,3,"pole","School gatepost");
      }
      b.sign("school",0,5.8,-3.08,17,2.1,0,"CHINAR VALLEY","PRIMARY SCHOOL  ·  1982","#185346","#fff1bd","#e6bd64");
      b.cylinder(13,6.5,4,.17,13,.17,iron);
      b.hit(13,4,.1,.1,13,"pole","Flagpole");
      b.box(14.68,11.8,4,3.24,1.96,.08,"#175446");
      b.box(13.44,11.8,4,.8,1.96,.11,plaster);
      b.box(-3,.174,9,19,.035,4.3,"#aca077");
      for(const x of [-11,5]) {
        b.box(x,.21,9,.15,.04,4.36,plaster);
        for(let i=-1;i<2;i++)b.cylinder(x,.64,9+i*.17,.06,.91,.06,timber);
      }
      for(const s of [-1,1]) {
        b.tree(s*19,10,8.5);
        b.box(14.5*s,1,20,17,2,.41,"#b86747");
        b.hit(14.5*s,20,8.5,.21,2,"rail","School gate");
      }
    } else if (d.archetype === "railway") {
      // KOHSAR MOUNTAIN RAILWAY STATION (Heritage hill station, iron track, vintage steam locomotive + coaches!)
      apron("#9e9280"); // Gravel station yard
      b.box(-6,.068,24.5,17,.38,13,"#bfaa85");
      arcade(b,-6,14,7,"#847353");
      for(const sign of [-1,1]) {
        b.tree(sign*34,11,9.5);
        b.box(sign*24,.23,11,1.25,.21,10.75,plaster);
      }
      // Heritage sandstone & forest-green gable station house
      b.box(-6, 4.2, 8, 26, 8.4, 12, "#d8c3a5");
      b.box(-6, 8.8, 8, 28, 1.2, 14.5, "#245448"); // Green hill-station roof
      b.box(-6, 10.6, 8, 22, 2.6, 9, "#1f473d");
      b.box(-6, 4.4, -1, 34, 0.35, 7.5, "#2d5f52"); // Timber platform awning
      for (const px of [-20, -11, -2, 7]) {
        b.box(px, 2.2, -4.2, 0.42, 4.4, 0.42, "#593b2c");
      }
      // Raised stone passenger platform
      b.box(0, 0.75, -1, 66, 1.1, 7.5, "#b7ab98");
      // Railway tracks (steel rails + timber sleepers extending 120m across the mountain shelf!)
      for (let rx = -58; rx <= 58; rx += 2.2) {
        b.box(rx, 0.34, -8.5, 0.45, 0.16, 3.6, "#5c4230");
      }
      b.box(0, 0.48, -7.4, 118, 0.16, 0.22, "#7f8c96");
      b.box(0, 0.48, -9.6, 118, 0.16, 0.22, "#7f8c96");
      // Vintage Steam Locomotive (black boiler, brass dome, red cowcatcher, warm headlamp!)
      b.cylinder(22, 2.4, -8.5, 3.14, 11.5, 3.14, "#1c222a",0,0,Math.PI/2);
      b.box(22,1.44,-8.5,12.5,.72,3.32,"#672521");
      for (const x of [17.8,20.3,22.8,25.8]){
        b.cylinder(x,1.4,-8.5,1.82,3.64,1.82,iron,Math.PI/2);
        b.cylinder(x,1.4,-8.5,1.26,3.72,1.26,"#a04b32",Math.PI/2);
      }
      b.box(18, 3.6, -8.5, 3.8, 2.4, 3.3, "#27313d"); // Engineer cab
      b.cylinder(25.5, 4.1, -8.5, 1.0, 2.1, 1.0, "#15191f");
      b.cylinder(25.5, 5.23, -8.5, 1.43, .35, 1.43, "#15191f");
      b.bulb(22.5, 3.9, -8.5, 1.3, 1.1, 1.3, "#d4a441");
      b.box(28.4, 1.3, -8.5, 1.6, 1.3, 3.1, "#a62b2b"); // Red cowcatcher
      b.glow(28.1, 2.9, -8.5, 0.24, 0.85, 0.85, "#fff0a8"); // Warm locomotive headlamp
      // Two heritage forest-green & cream passenger coaches!
      for (const cx of [3, -15]) {
        b.box(cx, 2.6, -8.5, 15.5, 3.2, 3.2, "#245749");
        b.box(cx, 4.35, -8.5, 15.9, 0.45, 3.4, "#d9cfb8");
        b.glow(cx, 2.9, -6.85, 13.2, 1.05, 0.12, "#ffe296"); // Warm lit carriage windows
        b.glow(cx, 2.9, -10.15, 13.2, 1.05, 0.12, "#ffe296");
        b.hit(cx,-8.5,7.75,1.6,4.59,"building","Railway coach");
        for(const end of [-5.66,5.66]) b.cylinder(cx+end,1,-8.5,1.09,3.19,1.09,iron,Math.PI/2);
      }
      // Semaphore railway signal mast
      b.box(34, 5.2, -5.5, 0.42, 10.4, 0.42, "#d4cab8");
      b.box(34, 9.2, -4.4, 0.22, 0.65, 2.4, "#dc2626");
      b.glow(34, 9.6, -5.5, 0.55, 0.55, 0.55, "#4ade80");
      b.sign("sig-rail", -6, 6.2, 14.3, 16, 1.8, 0, "KOHSAR RAILWAY", "ALTITUDE 1,420M · MOUNTAIN LINE", "#1e463a", "#ffeaad", "#d4a441");
      b.hit(-6, 8, 13.5, 6.5, 9, "building", "Kohsar Station House");
      b.hit(22.5,-8.5,6.61,1.82,5.26,"building","Locomotive");
      b.hit(0,-1,33,3.75,1.3,"building","Station platform");
    } else if (d.archetype === "diner") {
      // BIG CEDAR PASS ROADSIDE DINER & SCENIC OVERLOOK!
      apron("#4c525c"); // Turnout pad
      b.box(-4, 2.6, -2, 18, 5.2, 10, "#9c3e2c"); // Classic timber & brick roadside diner
      b.box(-4, 5.4, -2, 19.6, 0.6, 11.4, "#284d66"); // Turquoise roof overhang
      b.glow(-4, 4.8, 3.2, 16, 0.45, 0.2, "#ff9955"); // Neon eaves tube
      b.pane(-4, 2.4, 3.1, 14, 2.2, 0.14, "#7cc4d9");
      b.glow(-4, 2.3, 2.7, 13, 1.8, 0.2, "#ffd98c"); // Warm glowing diner interior
      // Towering Highway Roadside Diner Sign ("BIG CEDAR DINER")
      b.box(12, 5.2, 4, 0.55, 10.4, 0.55, "#3b424c");
      b.box(12, 8.2, 4, 7.6, 3.8, 0.8, "#1f3c52");
      b.glow(12, 8.2, 4.45, 7.0, 3.2, 0.16, "#ffcf6e");
      b.sign("diner-sign",12,8.2,4.59,6.81,2.96,0,"CHAI","BIG CEDAR","#1e3848","#ffde6c","#f4b144");
      b.hit(12,4,.275,.275,10.4,"pole","Diner sign");
      // Outdoor scenic picnic terrace overlooking the mountain pass
      b.bistroTable(-8, 8, "#d97736");
      b.bistroTable(-1, 8, "#2a7b6f");
      b.bistroTable(6, 8);
      b.sign("sig-diner", -4, 6.5, 3.8, 14, 1.8, 0, "BIG CEDAR DINER", "HOT COFFEE · PASS OVERLOOK", "#1e3a4c", "#ffd670", "#f97316");
      b.hit(-4, -2, 9.5, 5.5, 6, "building", "Big Cedar Diner");
    } else if (d.archetype === "farmstead") {
      // PINE CREST FARMSTEAD & ORCHARD (Western Pine Dirt Track destination!)
      apron("#94846b");
      b.box(-10, 3.4, -6, 14, 6.8, 11, "#d9cbb4"); // Stone farmhouse
      b.box(-10, 7.6, -6, 15.8, 2.2, 12.6, "#8c4232"); // Terracotta pitched cap
      b.glow(-10, 3.1, -0.4, 6, 1.6, 0.16, "#ffde94");
      b.box(12, 3.8, -8, 15, 7.6, 12, "#87392b"); // Red timber barn
      b.box(12, 8.2, -8, 16.2, 1.6, 13.2, "#464d56");
      // Orchard rows, wooden paddock fence & stacked hay bales
      for (const ox of [-20, -12, 2, 10, 20]) {
        b.tree(ox, 12, 6.5, ox % 20 === 0 ? "#b86b3a" : "#4b7a46");
      }
      for (let fx = -24; fx <= 24; fx += 6) {
        if (fx===-6||fx===0) continue;
        b.box(fx, 0.8, 20, 5.4, 0.22, 0.22, "#6b4d38");
        b.box(fx, 0.65, 20, 0.26, 1.3, 0.26, "#593e2c");
        b.hit(fx,20,2.7,.13,1.31,"rail","Orchard fence");
      }
      b.box(2, 0.85, 4, 2.2, 1.5, 2.2, "#cfa858");
      b.box(4.8, 0.85, 4.5, 2.2, 1.5, 2.2, "#c29b4d");
      b.hit(-10, -6, 7.5, 6, 8, "building", "Pine Crest Farmhouse");
      b.hit(12, -8, 8, 6.5, 9, "building", "Pine Crest Barn");
    } else if (d.archetype === "park_pavilion") {
      // CROWN PARK CHAI PAVILION & NEIGHBORHOOD SPORTS COURT!
      apron("#c8bca8");
      // Timber chai pavilion
      b.box(-9, 3.6, 0, 11, 0.45, 14, "#2c6154");
      for (const px of [-13.5, -4.5]) {
        for (const pz of [-6, 6]) {
          b.box(px, 1.8, pz, 0.45, 3.6, 0.45, "#6b4330");
        }
      }
      b.box(-9, 1.1, 0, 3.2, 2.2, 6.5, "#8c4a32");
      b.glow(-9, 3.1, 0, 6, 0.3, 8, "#ffe296");
      // Neighborhood basketball / recreation court!
      b.box(9, 0.22, 0, 15, 0.08, 24, "#35687a");
      b.box(9, 0.26, 0, 13.6, 0.04, 22.6, "#b85c38");
      b.box(9, 0.28, 0, 13.6, 0.04, 0.24, "#f4f1ea");
      for (const hz of [-11.5, 11.5]) {
        b.box(9, 2.2, hz, 0.3, 4.4, 0.3, "#374151");
        b.box(9, 3.8, hz - Math.sign(hz) * 0.6, 2.2, 1.3, 0.15, "#f8fafc");
      }
      b.bistroTable(-9, 10, "#d1683a");
      b.bistroTable(-9, -10, "#2f7a64");
      b.sign("sig-park", -9, 4.4, 7.4, 9, 1.3, 0, "CROWN CHAI PAVILION", "KASHMIRI TEA & COURT", "#1f4d43", "#ffe6a3", "#e6a947");
      b.hit(-9, 0, 2.0, 3.6, 3, "counter", "Crown Chai Counter");
    }
  }

  for(const home of courtyardHomes()) courtyard(builder(home),home);
  return { cells: [...cells.values()], signs, colliders, trunks, crowns };
}

let cached: ReturnType<typeof buildAllDestinations> | undefined;
export function venueLayout() {
  return cached ??= buildAllDestinations();
}

