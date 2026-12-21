import {harbors,onPier} from "./relief";
import {developedLot} from "./housing";
import {ROUNDABOUTS} from "./roadNetwork";
import {shores,crossings} from "./sound";
import {civicSignals, crossingOffset, stopBar} from "./civic";
import type {CityLayoutResult} from "./layout";
type Part = [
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
export function scenery(layout: CityLayoutResult, mask: number) {
  const stone: Part[] = [],
    leaf: Part[] = [],
    roofs: Part[] = [],
    lamps: Part[] = [];
  const rails: [number,number,number,number,number][]=[];
  const supports:[number,number,number,number,number,number][]=[];
  const trunks: [number,number,number][]=[];
  const tree = (x: number, z: number, i: number, k: number) => {
    if(onPier(x,z)||developedLot(x,z,3))return;
    const h = 6.5 + ((((k * 17) % 7) + 7) % 7);
    trunks.push([x,z,h]);

    const col =
      i === 2 ? "#c97a6b" : i === 6 ? "#a86137" : k % 3 ? "#355d45" : "#567542";
    if(i===0||i===3)for(let n=0;n<5;n++){
      const a=k*13+n*2.4,r=h*(.29+.06*Math.sin(n+k))
      leaf.push([x+r*Math.cos(a),h*(1.07+.22*Math.sin(a*3)),z+r*Math.sin(a),h*.52,h*.49,h*.55,["#456b3e","#647d42","#315743","#768749","#4e7446"][n]])
    }
    leaf.push(
      [x, h, z, h * 0.77, h * (.84+.19*Math.sin(k)), h * 0.77, col],
      [
        x - 1.9+1.2*Math.sin(k*1.7),
        h * 0.77,
        z - 1.2,
        h * 0.67,
        h * 0.69,
        h * 0.59,
        k % 3 ? "#3e6942" : "#6f894c",
      ],
      [x + 2+.9*Math.cos(k), h * 0.8, z + 2*Math.sin(k), h * 0.62, h * 0.71, h * 0.62, col],
    );
  };
  layout.sectors.forEach(({ rect: r, centerX: x, centerZ: z }, i) => {
    const s = shores[i],
      w = r.maxX - r.minX,
      d = r.maxZ - r.minZ,
      c = s.color;
    const on = mask & (1 << i);
    stone.push(
      [x, -6, z, w, 11.4, d - 40, "#735856"],
      [
        x,
        -0.56,
        z,
        w + 2,
        1,
        d - 40,
        [
          "#7b925a",
          "#afa49a",
          "#ae9985",
          "#a9aaa4",
          "#aea091",
          "#9ca5a8",
          "#987e70",
        ][i],
      ],
    );
    // Crosswalks flank the civic avenue. Leave the central park paths open.
    if(i===0||i===1||i===2){
      // Crown Park owns the shared boundary at -420. Paint it just once.
      const first = i === 0 && civicSignals.includes(z-s.m*s.d) ? -s.m : 1-s.m;
      for(let row=first;row<s.m;row++){
        if (row===0 && ROUNDABOUTS.some(rb=>rb.districtId===i)) continue;
        if(i===0&&Math.abs(row)<3&&row!==0)continue
        const corner=z+row*s.d
        for(const side of [-1,1]){
          for(let stripe=-4;stripe<=4;stripe++)
            stone.push([x+stripe*1.9,.138,corner+side*crossingOffset,1.05,.026,4.1,"#efdcb4"])
          stone.push([x+side*5,.14,corner+side*stopBar,8,.03,.38,"#ffefc8"])
          for(const bank of [-1,1]){
            stone.push([x+bank*10.9,.18,corner+side*crossingOffset,1.65,.08,3.8,"#d3984f"])
          }
        }
      }
    }
    // Break up vacant dock blocks with a planted waterfront park.
    if (i === 4 || i === 1)
      for (let row = -s.m; row < s.m; row++)
        for (let col = -s.n; col < s.n; col++) {
          const u = Math.abs(col + 0.5);
          if (!(
            (i === 4 && row >= 2 && u > 4 - row) ||
            (i === 1 && row === -4 && u > 2)
          ))
            continue;
          const X = x + (col + 0.5) * s.w,
            Z = z + (row + 0.5) * s.d;
          if (developedLot(X,Z)) continue;
          stone.push(
            [X, 0.01, Z, s.w - 20, 0.12, s.d - 20, "#79a268"],
            [X, 0.11, Z, 6, 0.14, s.d - 18, "#e7cc94"],
            [X, 0.12, Z, s.w - 16, 0.14, 5, "#e7cc94"],
          );
          for (let k = 0; k < 44; k++) {
            const dx = Math.sin(k * 45.6) * 51,
              dz = Math.sin(k * 13.2) * 34;
            if (Math.abs(dx) > 7 && Math.abs(dz) > 6)
              tree(X + dx, Z + dz, i, k);
          }
        }
    for (let j = 0; j < 4; j++) {
      const horiz = j % 2 === 0,
        sign = j < 2 ? 1 : -1,
        span = horiz ? w : d;
      if (horiz) continue;
      for (let t = -span / 2 + 22; t < span / 2 - 15; t += 30) {
        if (Math.abs(t) < 24) continue;
        const a = x + (horiz ? t : sign * (w / 2 - 6)),
          b = z + (horiz ? sign * (d / 2 - 6) : t);
        // Adjacent shores can have different block pitches. Leave both
        // shores' carriageways clear before generating trunk AND crown.
        if(layout.roads.some(r=>Math.abs(a-Math.max(Math.min(r.x1,r.x2),Math.min(a,Math.max(r.x1,r.x2))))<=r.width/2+.5 &&
          Math.abs(b-Math.max(Math.min(r.z1,r.z2),Math.min(b,Math.max(r.z1,r.z2))))<=r.width/2+.5 &&
          !r.id.startsWith("pier")&&!r.id.startsWith("calder")))continue;
        tree(a, b, i, t);
        if (on) lamps.push([a, 2, b, 1, 4, 1, c]);
      }
    }
    for (const sign of [-1, 1]) {
      if (i === 0 || i === 3 || (i === 6 && sign === 1) || (i === 5 && sign === 1)) continue;
      for (let j = -3; j <= 3; j++)
        if (j !== 0) {
          // The outer wharves of Prism Quay and Red Hook now carry the coast road.
          // Keep the warehouses and their foundations out of both approaches.
          if(Math.abs(j)===3 && harbors.some(port=>port.sign===sign && port.z===z && Math.abs(x+sign*w/2-port.x)<35))continue;
          const len = 38 + Math.abs(31 * Math.sin(j * 13 + i));
          stone.push([
            x + sign * (w / 2 + len / 2 - 4),
            -4,
            z + j * 101,
            len,
            7,
            29,
            "#8d7767",
          ]);
          if ((i + j) % 2 === 0)
            stone.push([
              x + sign * (w / 2 + len / 2 - 6),
              4,
              z + j * 101,
              len * 0.79,
              9,
              23,
              "#875746",
            ]);
        }
    }
    if (!i)
      for (let j = 0; j < 720; j++) {
        const a = Math.sin(j * 38.1) * 132,
          b = Math.sin(j * 7.79) * 304;
        if (
          // Clear foliage and trunk collisions from the three playable interiors.
          [[69,-44],[-76,-56],[56,62]].some(([x,z])=>Math.abs(a-x)<20&&Math.abs(b-z)<17) ||
          (Math.abs(a) < 29 && b < -220) ||
          Math.abs(a) < 21 ||
          Math.abs(b) < 22 ||
          ((a + 76) / 56) ** 2 + ((b + 180) / 99) ** 2 < 1
        )
          continue;
        tree(a, b, j % 9 === 0 ? 6 : i, j);
      }
  });
  for (const [k, b] of layout.buildings.entries()) {
    const { x, z, width: w, depth: d, sectorId: i } = b;
    stone.push([x, 0.01, z, w + 3, 0.19, d + 3, "#746056"]);
    if (k % 3 !== 1) tree(x + w * 0.52, z + d * 0.49, i, k);
    if (k % 4 === 0) tree(x - w * 0.51, z - d * 0.49, i, k + 2);
    if (mask & (1 << i)) {
      const side = k % 2 === 0 ? 1 : -1;
      stone.push([
        x + side * w * 0.5,
        4.5,
        z + d * 0.49,
        0.36,
        9,
        0.36,
        "#49343a",
      ]);
      lamps.push([x + side * w * 0.5, 9, z + d * 0.49, 1.7, 2, 1.7, "#ffe09a"]);
    }
  }
  for(const port of harbors){
    const {sign,x,z,path}=port
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz)
      function deck(side:number,y:number,w:number,h:number,d:number,color:string,lit=false){
        const u=(a.x+b.x)/2+side*dz/len,v=(a.z+b.z)/2-side*dx/len
        ;(lit?lamps:stone).push([u,y,v,w,h,d,color,0,0,yaw])
      }
      deck(0,-1.45,21,3,len+2.1,"#394056")
      deck(0,.1,.24,.045,len*.63,"#fff1c1")
      for(const dir of [-1,1]){
        deck(dir*8.7,.16,2.85,.26,len+2,"#ccb397")
        deck(dir*9.92,1.25,.26,.32,len+2,"#644e43")
        deck(dir*9.92,.72,.33,1.52,.33,"#423f45")
        deck(dir*6.95,.094,.2,.06,len+.4,"#ffdf87")
        if(i%2===0){deck(dir*8.7,3,.19,6,.21,"#323540");deck(dir*8.7,6,.69,.92,.69,"#ffda84",true)}
      }
      if(i%3===0)deck(0,-8,13,15,4,"#76695b")
    }
    if(sign<0){
      for(let i=-2;i<=2;i++){
        const Z=z+i*76,X=x+sign*89
        stone.push([X,-5,Z,127,5,9,"#7c6c5e"])
        stone.push([X,-4,Z,135,9,68,"#6c665f"])
        for(let row=-1;row<=1;row++)for(let j=-3;j<=3;j++)for(let k=0;k<1+Math.abs((row+j+i)%3);k++){
          const u=X+15*j,v=Z+row*17
          stone.push([u,3+5*k,v,14,4.88,6,["#8f3e32","#355d72","#b37a36","#2b5e58"][(i+j+k+row+12)%4]])
          for(const dir of [-1,1])stone.push([u+dir*6.7,3+5*k,v,.3,5,6.18,"#423b35"])
        }
        if(i%2===0){
          stone.push([X-48,23,Z,5,46,6,"#b8732d"],[X-48,47,Z,9,5,10,"#c98c3a"],[X-42,54,Z,5,4,87,"#c58432"],[X-42,38,Z+36,.5,29,.5,"#393b46"],[X-42,23,Z+36,6,3,3,"#cfa04b"])
          for(let j=-3;j<=3;j++)stone.push([X-42,58,Z+j*11,2,12,1,"#dfb457",j%2?.98:-.98])
        }
      }
    }
  }
  const streets=layout.roads.filter(r=>r.y1===undefined && !r.id.startsWith("pier") && !r.id.startsWith("calder"));
  const entries=layout.roads.filter(r=>r.y1!==undefined && !r.id.startsWith("rb-") && (r.y1===0 || r.y2===0));
  for (const r of layout.roads) {
    if (
      r.id.startsWith("calder") ||
      r.id.startsWith("pier") ||
      // Sampled corridors and circular junctions own their swept road geometry.
      r.y1 !== undefined
    )
      continue;
    const horizontal = Math.abs(r.z1 - r.z2) < 0.05,
      span = r.id.startsWith("span"),
      length = Math.hypot(r.x2 - r.x1, r.z2 - r.z1),
      width = r.width;
    const isAvenue = r.roadClass === "avenue";
    const isCommercial = r.roadClass === "commercial";
    const k = Number(r.id.slice(4)),
      pair = crossings[k];
    const on = span && pair.every((i) => mask & (1 << i));
    const color = span ? shores[pair[1]].color : "#fff2d9";
    function add(
      t: number,
      side: number,
      y: number,
      w: number,
      h: number,
      d: number,
      col: string,
      lit = false,
      angle = 0,
    ) {
      const x = (r.x1 + r.x2) / 2 + (horizontal ? t : side),
        z = (r.z1 + r.z2) / 2 + (horizontal ? side : t);
      (lit ? lamps : stone).push([
        x,
        y,
        z,
        horizontal ? d : w,
        h,
        horizontal ? w : d,
        col,
        horizontal ? 0 : -angle,
        horizontal ? angle : 0,
      ]);
    }
    add(0, 0, span ? -1.43 : horizontal ? -.123 : -.12, width, span ? 3 : .36, length, "#394056");
    // Clip markings and drains against the full width of a crossing. Two
    // offset T junctions may overlap, so consume their union in station order.
    const cuts:[number,number][]=[];
    const clip=(x:number,z:number,radius:number)=>{
      const t=horizontal ? x-(r.x1+r.x2)/2 : z-(r.z1+r.z2)/2;
      if(Math.abs(t)<=length/2+.01)cuts.push([t-radius,t+radius]);
    };
    for(const cross of streets){
      if(horizontal && cross.x1===cross.x2 && r.z1>=Math.min(cross.z1,cross.z2) && r.z1<=Math.max(cross.z1,cross.z2))
        clip(cross.x1,r.z1,cross.width/2+.6);
      if(!horizontal && cross.z1===cross.z2 && r.x1>=Math.min(cross.x1,cross.x2) && r.x1<=Math.max(cross.x1,cross.x2))
        clip(r.x1,cross.z1,cross.width/2+.6);
    }
    for(const e of entries) for(const [X,Z] of [[e.x1,e.z1],[e.x2,e.z2]])
      if(Math.abs(horizontal?Z-r.z1:X-r.x1)<.01)clip(X,Z,e.width*.55);
    cuts.sort((a,b)=>a[0]-b[0]);
    cuts.push([length/2,length/2]);
    let start=-length/2;
    for(const [end,next] of cuts){
      const run=end-start,mid=(start+end)/2;
      if(run>3){
        for(let t=start+5;t<end-3;t+=14)
          add(t,0,.114,.28,.035,6,isAvenue?"#ffd778":"#fff0bf");
        for(const sign of [-1,1]){
          add(mid,sign*(width/2-1),.095,.25,.04,run,"#e9d9b9");
          if(isAvenue){
            add(mid,sign*(width/2-1.55),.092,.87,.03,run,"#295f5b");
            add(mid,sign*(width/2-2.02),.098,.16,.035,run,"#e6efe8");
          }
          if(isCommercial)for(let t=start+5;t<end-3;t+=14)
            add(t,sign*(width/2-1.45),.098,1.9,.03,.2,"#dce3ea");
        }
      }
      start=Math.max(start,next);
    }
    for (const sign of [-1, 1]) {
      if(!span){
        for(let t=-length/2+34;t<length/2;t+=105){
          if(cuts.some(([a,b])=>t>a-2&&t<b+2))continue;
          add(t,sign*(width/2-1.83),.103,1.04,.046,2.12,"#222c36")
          for(let j=-3;j<=3;j++)add(t+j*.27,sign*(width/2-1.83),.14,.91,.04,.081,"#777779")
        }
        continue
      }
      // Bridge centerlines end on a perpendicular perimeter street.
      const approach=layout.roads.filter(s=>s.x1===s.x2&&(s.x1===r.x1||s.x1===r.x2));
      const guard=length-Math.max(0,...approach.map(s=>s.width));
      rails.push([(r.x1+r.x2)/2,r.z1+sign*13,guard/2,.375,2]);
      add(0,sign*13,.45,.75,.96,guard,"#b7ab95");
      add(0,sign*13,1.52,.19,.13,guard,"#52616a");
      add(0,sign*12.87,-1.13,1.02,1.88,guard,"#655045");
      add(0,sign*13.34,-.43,.21,.32,guard,"#e3bd85");
      const panels=Math.ceil(guard/2.8);
      for(let q=0;q<panels;q++){
        const t=guard*((q+.5)/panels-.5);
        add(t,sign*13,1.49,.275,1.23,.22,"#46505a");
        if(q%5===0){
          add(t,sign*13,-1.15,1.46,2.8,.72,"#a75138");
          add(t,sign*13,2.51,.56,.82,.56,"#fff2d4",true);
        }
      }
      add(0, sign * 13, 2.1, 0.8, 0.32, guard, on ? "#62ffde" : color, true);
      for (const end of [-1, 1]) {
        const t = end * length * 0.23;
        const X=(r.x1+r.x2)/2+t;
        supports.push([X,r.z1+sign*14,2.5,2,90,-12],[X,r.z1+sign*15,7,5,14,-12],
          [X,r.z1+sign*14,3.93,2.925,7.4,1.3]);
        add(t, sign * 14, 33, 4, 90, 5, "#a04c3f");
        add(t, sign * 15, -5, 10, 14, 14, "#776b64");
        add(t,sign*14,5,5.85,7.4,7.86,"#b9a791");
        for(const level of [9,54,62,74])add(t,sign*14,level,5.36,1.12,6.19,"#e4c098");
        for(const edge of [-1,1]) add(t+edge*2,sign*16,36,.47,70,.73,"#d8885a");
        add(t, sign * 14, 77, 5, 3, 6, color, true);
        if (sign === 1) add(t, 0, 59, 31, 4, 5, "#99352b");
        for (let j = -7; j <= 7; j++) {
          const dx = j * length * 0.028;
          add(
            t + dx / 2,
            sign * 14,
            36,
            0.42,
            Math.hypot(68, dx),
            0.42,
            "#ffe4bc",
            false,
            Math.atan2(dx, 68),
          );
        }
      }
    }
  }
  // Sculpted urban traffic roundabouts with circular carriageway, yield stripes,
  // stone curb ring, planted central island, ornamental trees, and warm lantern pedestal.
  for (const rb of ROUNDABOUTS) {
    const segs = 20;
    const stepAng = (Math.PI * 2) / segs;
    const chord = 2 * rb.radius * Math.sin(stepAng * 0.5) + 1.8;
    for (let i = 0; i < segs; i++) {
      const ang = (i + 0.5) * stepAng;
      const cx = rb.x + Math.cos(ang) * rb.radius;
      const cz = rb.z + Math.sin(ang) * rb.radius;
      const yaw = -ang;
      // Circular asphalt apron
      stone.push([cx, -0.12, cz, rb.roadWidth + 1.2, 0.36, chord, "#394056", 0, 0, yaw]);
      // Inner stone curb & outer edge stripe
      const ix = rb.x + Math.cos(ang) * (rb.islandRadius + 0.6);
      const iz = rb.z + Math.sin(ang) * (rb.islandRadius + 0.6);
      stone.push([ix, 0.14, iz, 0.9, 0.36, 2 * rb.islandRadius * Math.sin(stepAng * 0.5) + 0.6, "#cfc3ad", 0, 0, yaw]);
      if (i % 2 === 0) {
        stone.push([cx, 0.11, cz, 0.24, 0.03, chord * 0.55, "#ffeaad", 0, 0, yaw]);
      }
      // Directional chevron signs on the central island facing the 4 cardinal approaches
      if (i % 5 === 0) {
        const sx = rb.x + Math.cos(ang) * (rb.islandRadius - 1.4);
        const sz = rb.z + Math.sin(ang) * (rb.islandRadius - 1.4);
        stone.push([sx, 1.35, sz, 0.2, 2.2, 0.2, "#394654", 0, 0, yaw]);
        stone.push([sx, 2.15, sz, 0.18, 0.72, 1.45, "#204056", 0, 0, yaw]);
        lamps.push([sx, 2.15, sz, 0.22, 0.28, 0.95, "#ffd97d", 0, 0, yaw]);
      }
    }
    // Raised central landscaped island (cleanly inside hollow roundabout — zero road overlap!)
    stone.push([rb.x, 0.22, rb.z, rb.islandRadius * 1.48, 0.44, rb.islandRadius * 1.48, "#517c4c"]);
    stone.push([rb.x, 0.3, rb.z, rb.islandRadius * 1.05, 0.38, rb.islandRadius * 1.05, "#698f56", 0, 0, Math.PI / 4]);
    // Central architectural obelisk / fountain lantern
    stone.push([rb.x, 2.1, rb.z, 3.6, 3.8, 3.6, "#c9bda6"]);
    stone.push([rb.x, 5.8, rb.z, 1.8, 4.2, 1.8, "#d7cbb4"]);
    lamps.push([rb.x, 8.4, rb.z, 1.9, 1.4, 1.9, "#ffe19c"]);
    // 4 ornamental island trees + physical island curb blocker well inside the hollow core
    rails.push([rb.x, rb.z, rb.islandRadius * 0.78, rb.islandRadius * 0.78, 2.4]);
    for (let t = 0; t < 4; t++) {
      const ta = (t * Math.PI) / 2 + Math.PI / 4;
      tree(rb.x + Math.cos(ta) * (rb.islandRadius * 0.56), rb.z + Math.sin(ta) * (rb.islandRadius * 0.56), rb.districtId, t + 11);
    }
  }
  return { stone, leaf, roofs, lamps, trunks, rails, supports };
}
