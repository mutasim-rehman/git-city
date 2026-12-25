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
  palace: ["#772941", "marble", "throne", "Hall of audience"],
};
const pi = Math.PI;
export function suite(r: Residence): Inside {
  const [colour, floor, feature, name] = themes[r.key]!;
  const palace = r.tier === "palace", large = r.tier !== "villa";
  const paint = seen(colour), trim = seen(palace ? "#d6a34e" : "#624133");
  const high = palace ? 8 : large ? 6 : 5;
  const look: Look = {
    wall: seen("#f5e5cb"), stuff: "plaster", accent: { n: paint }, trim,
    floor, floorPaint: seen(floor === "boards" || floor === "herring" ? "#b77c52" : "#ebd6ae"),
    floorPaint2: paint, dado: [trim, 1.1, "panel"], top: large ? "coffer" : "beams", beam: trim,
  };
  const base = { y: LEVEL, high, look };
  const arch = (at: number): Opening[] => [{ kind: "arch", at, w: 3, high: 4.3, arch: palace ? "cusp" : "round" }];
  const windowAt = (at: number): Opening[] => [{ kind: "window", at, w: 4, drapes: paint, style: large ? "jali" : "wood" }];
  const lamp: Thing = [large ? "chandelier" : "pendant", 0, 0, 0, { h: high - 3.6 }];
  const rooms: Room[] = [
    { ...base, key: "hall", name, box: [-7, 7, -7, 7], w: arch(1), e: arch(1), n: large ? arch(0) : undefined,
      things: [lamp, [feature, large ? 4 : 0, -4.8, 0, { paint }], ["rug", 0, 1, 0, { w: 6, d: 8, paint }],
        ["sofa", -5.9, -3.7, pi/2, { paint }], ["coffee", -3.5, -3.6, pi/2], ["lamp", -6, -6],
        ["palm", 6, 5.7], ["console", -4.6, 6.4, pi], ["mirror", -4.6, 6.97, pi, { y: 2 }],
        ["tapestry", 0, 6.97, pi, { paint, w: 3, y: 1.4 }], ["sconce", 2.4, 6.95, pi, { y: 3 }], ["sconce", -2.4, 6.95, pi, { y: 3 }]] },
    { ...base, key: "bed", name: "Private suite", box: [-17.3,-7.3,-7,7], e: arch(1), w: windowAt(0),
      things: [[large ? "poster" : "bed",-12.3,-4.6,0,{paint}], ["nightstand",-15,-6], ["nightstand",-9.6,-6],
        ["wardrobe",-15,6.3,pi], ["vanity",-10,6.3,pi], ["rug",-12.3,0,0,{paint,w:5,d:4}], ["lantern",-12.3,0], ["plant",-16,5]] },
    { ...base, key: "dining", name: palace ? "Banquet room" : "Kitchen and dining", box: [7.3,17.3,-7,7], w: arch(1), e: windowAt(1),
      look: {...look, floor:"tile", dado:[paint,1.6,"tile"]},
      things: [["counter",9.5,-6.4],["cooker",12.4,-6.4],["sinkunit",14.6,-6.4],["fridge",16.4,-6.2],
        ["dining",12.5,1,pi/2,{second:paint}],["pendant",12.5,1],["cupboard",9,6.4,pi],["plant",16,6],["picture",12.5,6.96,pi,{y:2}]] },
  ];
  if (large) rooms.push({ ...base, key:"study", name:"The library", box:[-7,7,-17.3,-7.3], s:arch(0), n:windowAt(0),
    w: palace ? arch(-12) : undefined, e: palace ? arch(-12) : undefined,
    things:[["bookcase",-5,-16.8],["bookcase",5,-16.8],["desk",0,-13],["office",0,-14.6,pi],["globe",3,-14],
      ["wingchair",-4,-10,2,{paint}],["lamp",-5,-9],["chandelier",0,-12],["rug",0,-12,0,{w:7,d:6,paint}]] });
  if (palace) rooms.push(
    {...base,key:"music",name:"Recital chamber",box:[-17.3,-7.3,-17.3,-7.3],e:arch(-12),w:windowAt(-12),
      things:[["grand",-13,-14],["bench",-13,-11,pi],["chandelier",-12,-12],["tapestry",-12,-17.25,0,{paint}],["urn",-16,-8.5]]},
    {...base,key:"treasury",name:"Royal collection",box:[7.3,17.3,-17.3,-7.3],w:arch(-12),e:windowAt(-12),
      things:[["case",10,-15],["case",15,-15],["statue",12.5,-15],["roundrug",12,-11,0,{paint}],["chandelier",12,-12],["chest",15,-8.2,pi]]});
  return { rooms };
}
