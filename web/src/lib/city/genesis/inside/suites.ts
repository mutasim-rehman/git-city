import { seen } from "@/ink/palette";
import type { Residence } from "../index";
import type { Inside, Look, Opening, Room, Thing } from "./plan";

// Separate visit layer keeps the original solid facades and roofs intact.
export const LEVEL = 80;
export const ARRIVAL = 4;
const themes: Record<string, [string, Look["floor"], string, string]> = {
  bougainvillea: ["#99385c", "terrazzo", "easel", "Rose studio"],
  jharoka: ["#934522", "check", "takht", "Carved salon"],
  steps: ["#327782", "marble", "statue", "Sculpture hall"],
  liner: ["#254b70", "boards", "globe", "Chart room"],
  pomegranate: ["#952f38", "tile", "samovar", "Tea room"],
  pavilion: ["#49694b", "herring", "piano", "Music room"],
  nine: ["#515269", "stone", "tv", "Cinema lounge"],
  observatory: ["#323567", "boards", "telescope", "Star gallery"],
  wind: ["#a25833", "tile", "birdcage", "Ochre salon"],
  winter: ["#286654", "check", "palm", "Conservatory"],
  cypress: ["#305343", "herring", "clock", "Cypress hall"],
  skyline: ["#32587a", "terrazzo", "grand", "Sky lounge"],
  gulmohar: ["#a63825", "boards", "easel", "Flame gallery"],
  noor: ["#176966", "marble", "fountain", "Fountain court"],
  palace: ["#772941", "marble", "statue", "Lotus vestibule"],
};

// Each string is a storey, rows run north to south. H is the arrival axis.
// S marks the stair landing above H. A dot is open space outside the plan.
const plans: Record<string,string[]> = {
  bougainvillea: ["LKA/.H.", "BD./.S."],
  winter: [".KA../.AP../.LHC.", "...../..B../..SD."],
  palace: ["..CTG../.MRALQ./.KPHFE.", ".DBRBD./.UGAVO./...S..."],
};
const titles:Record<string,string> = {
  L:"Drawing room", K:"Kitchen and supper table", B:"Private suite", D:"Bath chamber",
  S:"Upper gallery", P:"Palm court", A:"Atelier", C:"Screening room", G:"Collection",
  M:"Recital hall", R:"Reading room", T:"Audience chamber", Q:"Games room",
  F:"Fountain salon", E:"Executive study", U:"Guest apartment", V:"Dressing room", O:"Sky watch",
};
const pi = Math.PI;
export function suite(r: Residence): Inside {
  const [colour,floor,feature,name] = themes[r.key]!;
  const paint=seen(colour), royal=r.key==="palace", modern=["skyline","nine","observatory","liner"].includes(r.key);
  const trim=seen(royal?"#b68137":modern?"#283641":"#643e2b");
  const high=royal?6:r.tier==="mansion"?5.8:4.8, pitch=high+.5;
  const look:Look={wall:seen(modern?"#d5d7ce":"#f6e7d0"),stuff:"plaster",trim,floor,
    floorPaint:seen(floor==="boards"||floor==="herring"?"#ac7350":"#ead9bd"),floorPaint2:paint,
    top:modern?"cove":royal?"coffer":"beams",beam:trim,dado:[trim,1.05,"panel"]};
  const rooms:Room[]=[], stairs:NonNullable<Inside["stairs"]>=[], doors:NonNullable<Inside["doors"]>=[];
  const levels=(plans[r.key]??["BDA/LHK"]).map(l=>l.split("/"));
  const origin=levels[0]!.findIndex(row=>row.includes("H"));
  const ox=levels[0]![origin]!.indexOf("H");
  const seed=Object.keys(themes).indexOf(r.key)*17;
  levels.forEach((rows,f)=>{
    const y=LEVEL+pitch*f;
    rows.forEach((row,j)=>[...row].forEach((code,k)=>{
      if(code===".")return;
      const x=(k-ox)*11.6,z=(j-origin)*11.6;
      const key=code==="H"?"hall":code+"_"+f+"_"+j+"_"+k;
      const things:Thing[]=[];
      const room:Room={key,name:code==="H"?name:titles[code]!,box:[x-5.65,x+5.65,z-5.65,z+5.65],y,high,
        look:{...look,accent:{n:paint}},things};
      if(code==="H")rooms.unshift(room);else rooms.push(room);
      const sides=["n","e","s","w"] as const;
      const neighbours=[rows[j-1]?.[k],row[k+1],rows[j+1]?.[k],row[k-1]];
      const outside=neighbours.map(a=>!a||a===".");
      const core=x===0&&z===0;
      const back=outside.findIndex(Boolean);
      const rot=core?0:Math.max(0,back);
      const turn=-rot*pi/2;
      function put(kind:string,u:number,v:number,a=0,o:Thing[4]={}){
        things.push([kind,x+u*Math.cos(turn)+v*Math.sin(turn),z+v*Math.cos(turn)-u*Math.sin(turn),a+turn,{seed:seed+things.length+j*3+k,...o}]);
      }
      sides.forEach((side,t)=>{
        const at=t%2?z:x;
        const other=neighbours[t];
        if(outside[t]){
          if(t!==rot || core)room[side]=[{kind:"window",at,w:modern?5:3.2,style:modern?"steel":royal?"jali":"wood",drapes:paint}];
          return;
        }
        const privateDoor=[code,other].some(a=>a==="D"||a==="B"||a==="U");
        const w=privateDoor?2.1:3.3;
        const opening:Opening=privateDoor?{kind:"door",at,w}:{kind:"arch",at,w,high:4.2,arch:royal?"cusp":modern?"segment":"round"};
        room[side]=[opening];
        if(privateDoor&&t<2)doors.push({x:x+(t?5.8:0),z:z+(t?0:-5.8),y,w,h:3.7,turn:t*pi/2,paint:trim,style:"panel"});
      });
      if(core&&f<levels.length-1)stairs.push({box:[-4.9,-2.55,-3.65,3.65],up:"n",y0:y,y1:y+pitch,paint:trim,runner:paint,rail:modern?"glass":"turned"});
      const light=royal?"chandelier":modern?"pendant":"lantern";
      put(light,0,0,0,{h:high-3.5});
      room.lamps=[{x,y:3.45,z,reach:10},{x:x+3.6,y:2,z:z-3.5,reach:5,hue:code==="D"?[.7,.96,1]:[1.2,.76,.45]}];
      if(code==="D"||code==="K")room.look={...look,floor:"tile",dado:[paint,2,"tile"],top:"plain"};
      else if(!["P","F"].includes(code))put(modern||code==="S"?"roundrug":"rug",core?1:0,.4,0,{w:core?4:6,d:6,paint});
      switch(code){
        case "H":case "S":
          put(code==="H"?feature:"case",3.55,-3.55,0,{paint});
          put("palm",4.8,4.7);put("wingchair",2.9,3.55,-2.4,{paint});put("side",4.35,2.8);
          put("lamp",4.9,-4.9);break;
        case "D":
          put("bath",0,-4.35);put("shower",-4.5,-4.5);put("wc",4.5,-4.8);
          for(const e of [-1,1]){put("basin",e*3.1,5.1,pi);put("mirror",e*3.1,5.62,pi,{y:2.6});put("towels",e*5.35,3,-e*pi/2)}
          put("plant",-4.8,4.8);put("mat",0,-2.6,0,{paint,w:3,d:1.3});break;
        case "B":case "U":
          put(modern?"bed":"poster",0,-3.35,0,{paint});put("bench",0,-.45,pi,{paint});
          for(const e of [-1,1])put("nightstand",e*2.65,-5);
          put("wardrobe",-3.6,5,pi);put("vanity",3.45,5,pi);put("mirror",3.45,5.62,pi,{y:2.5});put("palm",-4.7,-4.3);break;
        case "K":
          put("counter",-3.35,-5);put("cooker",-.45,-5);put("sinkunit",1.65,-5);put("fridge",4.45,-4.9);
          put("dining",0,.65,0,{second:paint});put("cupboard",-3.8,5,pi);put("urn",4.6,4.7);break;
        case "P":case "F":
          if(back>=0)put("fanlight",0,-5.62,0,{paint,w:8,y:1});put("fountain",0,0);for(const e of [-1,1])for(const b of [-1,1]){put("palm",4.65*e,4.65*b);put("plant",3.4*e,4.9*b)}
          put("bench",3.9,0,-pi/2,{paint});break;
        case "E":case "R":case "A":case "O":
          put(code==="A"?"easel":code==="O"?"telescope":"globe",3.6,-3.45,-.5);
          put("desk",-.5,-2.3);put("office",-.5,-3.85,pi,{paint});
          put("bookcase",-3.6,-5.2);put("bookcase",-3.6,5.2,pi);put("wingchair",3.55,3.4,-2.4,{paint});put("lamp",4.8,4.8);break;
        case "V":case "G":
          for(const e of [-1,1])for(const b of [-1,1])put(code==="G"?"case":"wardrobe",3.55*e,4.9*b,b===1?pi:0);
          put(code==="G"?"statue":"bench",0,0);break;
        case "M":case "Q":
          put(code==="M"?"grand":"billiard",0,-.8);put("bench",0,2,pi,{paint});put("clock",4.65,-4.9);put("palm",-4.5,4.65);break;
        case "T":
          put("throne",0,-4.35,0,{paint});
          put("fanlight",0,-5.63,0,{w:9,y:1.1,paint,n:17});
          for(const e of [-1,1]){
            put("column",4.65*e,-4.8,0,{h:high});
            put("urn",3.1*e,-4.7,0,{paint});
            put("bench",3.9*e,2.9,-e*pi/2,{paint});
            put("sconce",3.8*e,-5.6,0,{y:3.7});
          }
          break;
        default:
          put(code==="C"?"tv":"console",0,-4.45,0,{paint});
          put("sofa",0,3.2,pi,{paint});put("coffee",0,1.1);
          for(const e of [-1,1]){put("armchair",3.6*e,-1.9,-e*1.1,{paint});put("lamp",4.8*e,4.5);put("plant",4.8*e,-4.8)}
      }
      if(!core&&back>=0&&!["T","D","B","U","G","V","R","A","E","O"].includes(code))put("picture",-3.4,-5.62,0,{y:3,w:2.1,h:1.5,paint});
    }));
  });
  return {rooms,stairs,doors};
}



