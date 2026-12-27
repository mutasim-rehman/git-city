import { rising } from "./rising";
import { seen } from "@/ink/palette";
import type { Residence } from "../index";
import type { Inside, Look, Opening, Room, Thing } from "./plan";

// Separate visit layer keeps the original solid facades and roofs intact.
export const LEVEL = 80;
export const ARRIVAL = 4;
const themes: Record<string, [string, Look["floor"], string, string]> = {
  bougainvillea: ["#99385c", "terrazzo", "easel", "Rose studio"],
  jharoka: ["#934522", "check", "takht", "Carved salon"],
  steps: ["#245196", "marble", "statue", "Sculpture hall"],
  liner: ["#254b70", "boards", "globe", "Chart room"],
  pomegranate: ["#952f38", "tile", "samovar", "Tea room"],
  pavilion: ["#49694b", "herring", "piano", "Music room"],
  nine: ["#e66a32", "stone", "tv", "Cinema lounge"],
  observatory: ["#323567", "boards", "telescope", "Star gallery"],
  wind: ["#a25833", "tile", "birdcage", "Ochre salon"],
  winter: ["#286654", "check", "palm", "Conservatory"],
  cypress: ["#85492d", "herring", "clock", "Cypress hall"],
  skyline: ["#ad8868", "terrazzo", "grand", "Sky lounge"],
  gulmohar: ["#a63825", "boards", "easel", "Flame gallery"],
  noor: ["#176966", "marble", "fountain", "Fountain court"],
  palace: ["#772941", "marble", "statue", "Lotus vestibule"],
};

// Each string is a storey, rows run north to south. H is the arrival axis.
// S marks the stair landing above H. A dot is open space outside the plan.
const plans: Record<string, string[]> = {
  jharoka: ["KPL/.H.", "D.B/RSB"],
  steps: ["LK./.HA", "BD./.SR"],
  liner: ["LHK", "BSD", ".SO"],
  pomegranate: ["KFL/AH.", "DB./.SU"],
  pavilion: ["KHL", "BSD"],
  nine: ["GH", "LS", "KS", "MS", "BS", "PS", "DS", "CS", "FS"],
  observatory: [".EK/.HL", ".BD/.S.", ".O./.S."],
  wind: ["KPL/.HR", ".DB/.S."],
  cypress: ["KLRG/.H..", "DBV./.SG.", ".R../.S.."],
  skyline: ["..E./CLHK", "..B./..SD", "..V./..SQ"],
  gulmohar: ["K.P/LFH/.MA", "..D/.BS"],
  noor: ["RFG/LHK", "B.D/VSB"],
  bougainvillea: ["LKA/.H.", "BD./.S."],
  winter: [".KA../.AP../.LHC.", "...../..X../.BSD."],
  palace: ["..CTG../.MRALQ./.KPHFE.", ".DBRBD./.UGAVO./...S..."],
};
const titles: Record<string, string> = {
  L: "Drawing room",
  K: "Kitchen and supper table",
  B: "Private suite",
  D: "Bath chamber",
  S: "Upper gallery",
  P: "Palm court",
  A: "Atelier",
  C: "Screening room",
  G: "Collection",
  M: "Recital hall",
  R: "Reading room",
  T: "Audience chamber",
  Q: "Games room",
  F: "Fountain salon",
  E: "Executive study",
  U: "Guest apartment",
  V: "Dressing room",
  O: "Sky watch",
};
// Extra span per bay along the two axes. Keep the stair axis at the plot origin.
// Changing a bay moves both its dividing wall and the door shared by its neighbours.
type Finish = [number[], number[], string, string, Look["stuff"], Look["top"], Opening["arch"]];
const fabric: Record<string, Finish> = {
  bougainvillea: [[0, 1.4, 0], [1, 0], "#ffe9bf", "#70412c", "plaster", "beams", "round"],
  jharoka: [[0, 1, 0], [0, 1], "#ecce9c", "#542b21", "brick", "coffer", "ogee"],
  steps: [[1, 0.5, 0], [0.4, 1], "#fffaf2", "#407890", "plaster", "cove", "round"],
  liner: [[2, 0, 1], [0.5], "#e2ded1", "#24354e", "plank", "plain", "segment"],
  pomegranate: [[0, 1, 0], [1, 0], "#f3dcb8", "#934831", "plaster", "coffer", "cusp"],
  pavilion: [[1.4, 2, 1.4], [0], "#c9935e", "#462a23", "plank", "beams", "segment"],
  nine: [[2, 0], [1], "#d9d5c3", "#272541", "paint", "cove", "round"],
  observatory: [[0, 0.6, 1], [1, 0.5], "#bbbcc3", "#27394b", "block", "plain", "segment"],
  wind: [[0, 1, 1], [0.5, 1], "#e2b580", "#85432b", "block", "vault", "point"],
  winter: [[0, 0.5, 3, 0.5], [1, 2, 0], "#f6edc9", "#235548", "plaster", "coffer", "ogee"],
  cypress: [[2, 1, 0.5, 0], [1, 0], "#e6c08f", "#693c24", "block", "vault", "round"],
  skyline: [[1, 3, 0, 0.5], [2, 0], "#ccc8bf", "#362d2b", "paint", "cove", "segment"],
  gulmohar: [[2, 0, 1], [0, 2, 0], "#f2d7a7", "#703022", "plank", "beams", "round"],
  noor: [[0, 2, 0], [2, 0], "#fff3db", "#53867c", "plaster", "cove", "cusp"],
  palace: [[0, 2, 1.5, 5, 1.5, 2], [3, 2, 1], "#f7e6c3", "#b68137", "plaster", "coffer", "cusp"],
};
function bay(axis: number[], i: number, origin: number) {
  const half = (n: number) => 5.65 + (axis[n] ?? 0) / 2;
  let centre = 0;
  for (let n = Math.min(i, origin); n < Math.max(i, origin); n++) centre += half(n) + 0.3 + half(n + 1);
  return [Math.sign(i - origin) * centre, half(i)] as const;
}
const pi = Math.PI;
export function suite(r: Residence): Inside {
  const [colour, floor, feature, name] = themes[r.key]!;
  const paint = seen(colour),
    royal = r.key === "palace",
    modern = ["skyline", "nine", "observatory", "liner"].includes(r.key);
  const [widths, depths, plaster, wood, stuff, top, arch] = fabric[r.key]!;
  const trim = seen(wood);
  const high = r.key === "nine" ? 4.35 : royal ? 6 : r.tier === "mansion" ? 5.8 : 4.8,
    pitch = high + 0.5;
  const look: Look = {
    wall: seen(plaster),
    stuff,
    trim,
    floor,
    floorPaint: seen(floor === "boards" || floor === "herring" ? "#ac7350" : "#ead9bd"),
    floorPaint2: paint,
    top,
    beam: trim,
    dado: [trim, 1.05, "panel"],
  };
  const rooms: Room[] = [],
    stairs: NonNullable<Inside["stairs"]> = [],
    doors: NonNullable<Inside["doors"]> = [];
  const levels = plans[r.key]!.map((l) => l.split("/"));
  const origin = levels[0]!.findIndex((row) => row.includes("H"));
  const ox = levels[0]![origin]!.indexOf("H");
  const seed = Object.keys(themes).indexOf(r.key) * 17;
  levels.forEach((rows, f) => {
    const y = LEVEL + pitch * f;
    rows.forEach((row, j) =>
      [...row].forEach((code, k) => {
        if (code === ".") return;
        const [x, hw] = bay(widths, k, ox),
          [z, hd] = bay(depths, j, origin);
        const key = code === "H" ? "hall" : code + "_" + f + "_" + j + "_" + k;
        const things: Thing[] = [];
        const room: Room = {
          key,
          name: code === "H" ? name : titles[code]!,
          box: [x - hw, x + hw, z - hd, z + hd],
          y,
          high,
          look: { ...look, accent: { n: paint } },
          things,
        };
        if (code === "H") rooms.unshift(room);
        else rooms.push(room);
        const sides = ["n", "e", "s", "w"] as const;
        const neighbours = [rows[j - 1]?.[k], row[k + 1], rows[j + 1]?.[k], row[k - 1]];
        const outside = neighbours.map((a) => !a || a === ".");
        const core = x === 0 && z === 0;
        const back = outside.findIndex(Boolean);
        const rot = core ? 0 : Math.max(0, back);
        const turn = (-rot * pi) / 2;
        function put(kind: string, u: number, v: number, a = 0, o: Thing[4] = {}) {
          // Preserve furniture groups around the centre and keep fitted pieces against their walls.
          const extend = (p: number, half: number) =>
            p + Math.sign(p) * (half - 5.65) * Math.min(1, Math.max(0, (Math.abs(p) - 2.3) / 2.05));
          u = extend(u, rot % 2 ? hd : hw);
          v = extend(v, rot % 2 ? hw : hd);
          things.push([
            kind,
            x + u * Math.cos(turn) + v * Math.sin(turn),
            z + v * Math.cos(turn) - u * Math.sin(turn),
            a + turn,
            { seed: seed + things.length + j * 3 + k, ...o },
          ]);
        }
        sides.forEach((side, t) => {
          const at = t % 2 ? z : x;
          const other = neighbours[t];
          if (outside[t]) {
            if (t !== rot || core)
              room[side] = [
                {
                  kind: "window",
                  at,
                  w: r.key === "winter" || r.key === "skyline" ? 7.4 : modern ? 5 : 3.2,
                  foot: r.key === "winter" || r.key === "skyline" ? .35 : 1.2,
                  high: r.key === "winter" || r.key === "skyline" ? high - .55 : 3.8,
                  style: modern ? "steel" : royal ? "jali" : "wood",
                  drapes: paint,
                },
              ];
            return;
          }
          const privateDoor = [code, other].some((a) => a === "D" || a === "B" || a === "U");
          const w = privateDoor ? 2.1 : 3.3;
          const opening: Opening = privateDoor ? { kind: "door", at, w } : { kind: "arch", at, w, high: 4.2, arch };
          room[side] = [opening];
          if (privateDoor && t < 2)
            doors.push({
              x: x + (t ? hw + 0.15 : 0),
              z: t ? z : z - hd - 0.15,
              y,
              w,
              h: 3.7,
              turn: (t * pi) / 2,
              paint: trim,
              style: "panel",
            });
        });
        if (core && f < levels.length - 1)
          stairs.push({
            box: f % 2 ? [1.55, 3.8, -3.65, 3.65] : [-3.8, -1.55, -3.65, 3.65],
            up: f % 2 ? "s" : "n",
            y0: y,
            y1: y + pitch,
            paint: trim,
            runner: paint,
            open: r.key === "skyline",
            rail: modern ? "glass" : "turned",
          });
        const light =
          code === "K" || code === "D"
            ? "pendant"
            : royal || r.key === "winter" || r.key === "jharoka"
              ? "chandelier"
              : modern
                ? "pendant"
                : "lantern";
        if (r.key === "nine" && ["L", "M", "C"].includes(code)) put("orbit",0,0);
        else put(light, 0, 0, 0, { h: high - 3.5 });
        room.lamps = [
          { x, y: 3.45, z, reach: 10 },
          { x: x + 3.6, y: 2, z: z - 3.5, reach: 5, hue: code === "D" ? [0.7, 0.96, 1] : [1.2, 0.76, 0.45] },
        ];
        if (code === "D" || code === "K")
          room.look = {
            ...look,
            floor: modern ? "stone" : royal ? "marble" : "tile",
            dado: [paint, 2, modern ? "block" : "tile"],
            top: "plain",
          };
        else if (code === "C")
          room.look = {
            ...look,
            wall: seen("#493747"),
            floor: "carpet",
            floorPaint: paint,
            ceiling: trim,
            top: "cove",
          };
        else if (code === "R" || code === "E")
          room.look = {
            ...look,
            wall: seen("#e6c499"),
            floor: "herring",
            floorPaint: seen("#ad7148"),
            top: "coffer",
            dado: [trim, 1.8, "plank"],
          };
        else if (!["P", "F"].includes(code) && !(core && levels.length > 2))
          put(modern || code === "S" || code === "A" || code === "M" ? "roundrug" : "rug", core ? 1 : 0, 0.4, 0, {
            w: core ? 4 : 6,
            d: 6,
            paint,
          });
        const mediterranean = r.key === "steps" || r.key === "bougainvillea";
        const court = r.key === "pomegranate" || r.key === "wind";
        const cobalt = seen("#214f97");
        if ((royal && ["T","H","F","P"].includes(code)) || (court && ["P","F"].includes(code))) {
          const rug = things.findIndex(t => t[0] === "rug");
          if (rug >= 0) things.splice(rug,1);
          put("compass",core ? 1 : 0,0,0,{w:core ? 4.6 : 8.4,paint:royal ? seen("#273139") : paint});
        }
        if (!core && ((r.key === "winter" && ["K","L","P"].includes(code)) ||
            (r.key === "cypress" && ["K","L","R"].includes(code)) || (court && ["P","F"].includes(code)))) {
          put("ribs",0,0,-turn,{w:hw*2,d:hd*2,n:r.key === "winter" ? 1 : 0,paint:trim,second:seen("#b68757")});
        }
        if (r.key === "nine" && !core) {
          room.look = {...room.look,wall:seen("#f8e5c3"),ceiling:seen("#d8eee4"),trim:seen("#ba5938"),floorPaint:seen("#ebd6ae")};
        }
        switch (code) {
          case "H":
          case "S":
            if (levels.length > 2) {
              if (r.key === "nine")
                room.name = [
                  "Motor gallery",
                  "Arrival lounge",
                  "Supper club",
                  "Listening floor",
                  "Sleeping floor",
                  "Sky garden",
                  "Steam floor",
                  "Projection booth",
                  "Pool gallery",
                ][f]!;
              if (outside[0]) put(code === "H" ? feature : "case", 0, -4.25, 0, { paint });
              for (const e of [-1, 1]) {
                put("sconce", 5.6 * e, -3.5, (-e * pi) / 2, { y: 3 });
                put("picture", 5.6 * e, 3.45, (-e * pi) / 2, { y: 2.65, w: 1.8, h: 1.6, seed: seed + f * 3 + e + 1 });
              }
              break;
            }
            put(code === "H" ? feature : "case", 3.55, -3.55, 0, { paint });
            put("palm", 4.8, 4.7);
            put("wingchair", 2.7, 2.6, -2.4, { paint });
            put("side", 4.35, 2.8);
            if (feature !== "fountain") put("lamp", 4.9, -4.9);
            break;
          case "D":
            put("bath", 0, -4.35);
            put("shower", -4.5, -4.5);
            put("wc", 4.5, -4.8);
            for (const e of [-1, 1]) {
              put("basin", e * 3.1, 5.1, pi);
              put("mirror", e * 3.1, 5.62, pi, { y: 2.6 });
              put("towels", e * 5.35, 3, (-e * pi) / 2);
            }
            put("plant", -4.8, 4.8);
            put("mat", 0, -2.6, 0, { paint, w: 3, d: 1.3 });
            break;
          case "B":
          case "U":
            put(modern ? "bed" : "poster", 0, -3.35, 0, { paint });
            put("bench", 0, -0.45, pi, { paint });
            for (const e of [-1, 1]) put("nightstand", e * 2.65, -5);
            put("wardrobe", -3.6, 5, pi);
            put("vanity", 3.45, 5, pi);
            put("mirror", 3.45, 5.62, pi, { y: 2.5 });
            put("palm", -4.7, -4.3);
            break;
          case "K":
            put("counter", -3.35, -5, 0, { paint: trim });
            put("cooker", -0.45, -5, 0, { paint });
            put("sinkunit", 1.65, -5, 0, { paint: trim });
            put("fridge", 4.45, -4.9, 0, { paint: modern ? seen("#a6acad") : paint });
            put("dining", 0, 0.65, 0, { second: paint });
            put("cupboard", -3.8, 5, pi);
            put("urn", 4.6, 4.7);
            break;
          case "P":
          case "F":
            if (back >= 0)
              put(code === "F" ? "tapestry" : "fanlight", 0, -5.62, 0, {
                paint,
                w: code === "F" ? 4 : 8,
                y: code === "F" ? 2.6 : 1,
              });
            if (r.key === "winter") {
              put("round",0,0,0,{paint:seen("#ede1c8")});
              for (const side of [-1,1]) put("chair",side*1.95,0,-side*pi/2,{paint:seen("#75a68b")});
            } else put(code === "P" && royal ? "statue" : "fountain", 0, 0);
            for (const e of [-1, 1])
              for (const b of [-1, 1]) {
                put("palm", 4.65 * e, 4.65 * b);
                put("plant", 3.4 * e, 4.9 * b);
              }
            for (const e of [-1, 1]) put("bench", 3.65 * e, 2.85, (-e * pi) / 2, { paint, w: 2.1 });
            break;
          case "E":
          case "R":
          case "A":
          case "O":
            put(code === "A" ? "easel" : code === "O" ? "telescope" : "globe", 3.6, -3.45, -0.5);
            if (code === "R") put("bookcase", 3.6, 5.25, pi, { paint: trim });
            if (code === "A" && back >= 0) put("gallery", 0.3, -5.62, 0, { y: 2.7, seed });
            put("desk", -0.5, -2.3);
            put("office", -0.5, -3.85, pi, { paint });
            put("bookcase", -3.6, -5.2);
            put("bookcase", -3.6, 5.2, pi);
            put("wingchair", 3.55, 3, -2.4, { paint });
            put("lamp", 4.95, 4.15);
            break;
          case "V":
          case "G":
            for (const e of [-1, 1])
              for (const b of [-1, 1]) put(code === "G" ? "case" : "wardrobe", 3.55 * e, 4.9 * b, b === 1 ? pi : 0);
            put(code === "G" ? "statue" : "bench", 0, 0);
            break;
          case "M":
          case "Q":
            put(code === "M" ? "grand" : "billiard", 0, -0.8);
            put("bench", 0, 2, pi, { paint });
            put("clock", 4.65, -4.9);
            put("palm", -4.5, 4.65);
            break;
          case "T":
            put("throne", 0, -4.35, 0, { paint });
            put("fanlight", 0, -5.63, 0, { w: 9, y: 1.1, paint, n: 17 });
            for (const e of [-1, 1]) {
              put("column", 4.65 * e, -4.8, 0, { h: high });
              put("urn", 3.1 * e, -4.7, 0, { paint });
              put("bench", 3.9 * e, 2.9, (-e * pi) / 2, { paint });
              put("sconce", 3.8 * e, -5.6, 0, { y: 3.7 });
            }
            break;
          case "L": {
            const low = ["wind", "jharoka", "pavilion", "pomegranate", "gulmohar"].includes(r.key);
            put(low ? "takht" : modern ? "daybed" : "sofa", 0, 3.35, pi, { paint });
            put(low || mediterranean || r.key === "nine" ? "round" : "coffee", 0, 0.8, 0, { paint: trim });
            if (back >= 0) {
              put(r.key === "cypress" ? "hearth" : low ? "screen" : "console", 0, -5, 0, {
                paint: trim,
                h: r.key === "cypress" ? high : undefined,
              });
              if (mediterranean) put("porcelain",0,-5.62,0,{paint:cobalt,second:seen("#6398bc")});
              else if (!low && r.key !== "cypress") put("gallery", 0, -5.62, 0, { y: 3.1, seed });
            }
            for (const e of [-1, 1]) {
              put(low ? "pouf" : modern ? "armchair" : "wingchair", e * (mediterranean ? 2.25 : 3.35), -1.8, -e * .87, { paint:mediterranean ? cobalt : paint });
              put("palm", e * 4.7, -4.8);
              put(low ? "lantern" : "lamp", e * 4.6, 4.65, 0, low ? { h: high - 2.3 } : {});
            }
            break;
          }
          default:
            put(code === "C" ? "tv" : "console", 0, -4.45, 0, { paint });
            put("sofa", 0, 3.2, pi, { paint });
            put("coffee", 0, 1.1);
            for (const e of [-1, 1]) {
              put("armchair", 3.6 * e, -1.9, -e * 1.1, { paint });
              put("lamp", 4.8 * e, 4.5);
              put("plant", 4.8 * e, -4.8);
            }
        }
        if (!core && back >= 0 && !(mediterranean && code === "L") && !["T", "P", "F", "D", "B", "U", "G", "V", "R", "A", "E", "O"].includes(code))
          put("picture", -3.4, -5.62, 0, { y: 3, w: 2.1, h: 1.5, paint });
      }),
    );
  });
  const i = { rooms, stairs, doors };
  return royal || r.key === "winter" ? rising(i, royal) : i;
}
