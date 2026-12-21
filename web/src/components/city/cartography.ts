import type { RoadGraph } from "@/game/world/RoadGraph";
import type { PositionedBuilding } from "@/lib/types";
import { courtyardHomes } from "@/lib/city/housing";
import { surface } from "@/lib/city/relief";
import { WORLD_DESTINATIONS, destinationAprons } from "@/lib/city/landUse";
import { landscape } from "./terrainCache";

// The same 16 m height samples used in shadows and water. Build once per
// terrain packet. No terrain generation in a map click or a minimap update.
let relief: HTMLCanvasElement | undefined;
function reliefChart() {
  if (relief) return relief;
  const a=landscape().heights;
  const tile=document.createElement("canvas");
  tile.width=tile.height=512;
  const ctx=tile.getContext("2d")!, data=ctx.createImageData(512,512);
  for(let i=0;i<a.length;i++){
    const x=(i%512-256)*16, z=((i>>9)-256)*16;
    const high=a[i]*4-128, depth=surface(x,z)-high;
    const water=depth>1;
    const mountain=Math.min(1,Math.max(0,(high-118)/365));
    const forest=Math.min(1,Math.max(0,high/90));
    const color=water ? (depth>22?[34,78,94]:[45,100,113]) :
      [96-18*forest+94*mountain,135-16*forest+46*mountain,111-11*forest+42*mountain];
    const gradient=(a[i-1]??a[i])+(a[i-512]??a[i])-(a[i+1]??a[i])-(a[i+512]??a[i]);
    const light=water?0:Math.min(32,Math.max(-34,gradient*2.6))-(high>44 && a[i]%12===0?12:0);
    for(let c=0;c<3;c++)data.data[i*4+c]=color[c]+light;
    data.data[i*4+3]=255;
  }
  ctx.putImageData(data,0,0);
  relief=tile;
  return tile;
}

export function drawChart(g:CanvasRenderingContext2D, graph:RoadGraph, buildings:PositionedBuilding[], mini=false) {
  g.save();
  g.drawImage(reliefChart(),-4104,-4104,8192,8192);
  const districts=new Path2D(), lots=new Path2D();
  for(const b of buildings) {
    districts.rect(b.x-b.width/2-12,b.z-b.depth/2-13,b.width+24,b.depth+26);
    lots.rect(b.x-b.width/2,b.z-b.depth/2,b.width,b.depth);
  }
  g.fillStyle=mini?"#283f4b":"#57696b";
  g.fill(districts);
  g.fillStyle=mini?"#1d303d":"#354a53";
  g.fill(lots);
  g.fillStyle="#38755d";
  g.fillRect(-144,-315,288,630);
  for(const b of courtyardHomes()) {
    g.save();g.translate(b.x,b.z);g.rotate(-b.yaw);
    g.fillStyle="#354952";g.fillRect(-b.width/2,-b.depth/2,b.width,b.depth);g.restore();
  }
  for(const d of WORLD_DESTINATIONS) {
    const pad=destinationAprons[d.archetype];
    g.save();g.translate(d.x,d.z);g.rotate(-d.yaw);
    g.fillStyle="#a28f68";g.fillRect(-pad.w/2,-pad.d/2,pad.w,pad.d);g.restore();
  }
  // Group strokes, then paint casings below the carriageways. No seams
  // between adjacent chords, no per-segment React elements while driving.
  const layers=[
    {w:7,color:"#d7b788"}, {w:7,color:mini?"#859fab":"#acbbba"},
    {w:10,color:"#e0cfaf"}, {w:14,color:"#f6ecd1"}, {w:18,color:"#ffca6f"}
  ].map(layer=>({...layer,path:new Path2D()}));
  for(const r of graph.segments){
    const cls=r.roadClass;
    const idx=cls==="dirt"?0:cls==="highway"||cls==="mountain"||cls==="bridge"?4:
      cls==="avenue"||cls==="arterial"?3:cls==="rural"||cls==="collector"?2:1;
    const path=layers[idx].path;
    path.moveTo(r.x1,r.z1);path.lineTo(r.x2,r.z2);
  }
  g.lineCap="round";
  for(const outline of [true,false])for(const layer of layers) {
    g.lineWidth=layer.w+(outline?5:0);
    g.strokeStyle=outline?"#203541":layer.color;
    g.stroke(layer.path);
  }
  g.restore();
}
