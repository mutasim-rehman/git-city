import { seen } from "@/ink/palette";
import type { Inside } from "./plan";

export function rising(i: Inside, royal: boolean) {
  const hall = i.rooms.find((q) => q.key.startsWith(royal ? "T_" : "P_"))!;
  const [a, b, c, d] = hall.box,
    x = (a + b) / 2,
    z = (c + d) / 2,
    w = (b - a) / 2 - 2.65,
    l = (d - c) / 2 - 2.75;
  const upper = i.rooms.find((q) => q.y > hall.y && q.box[0] === a && q.box[2] === c)!;
  upper.name = royal ? "Gallery of the sun" : "Fern walk";
  upper.gallery = hall.atrium = [x - w, x + w, z - l, z + l];
  hall.look = { ...hall.look, top: "plain", ceiling: seen(royal ? "#532b26" : "#174538") };
  upper.look = { ...upper.look, top: "none", floor: "marble", floorPaint: seen("#d2bda2") };
  upper.things = [];
  hall.things = hall.things!.filter(
    (t) => !["chandelier", "ribs", "column", "bench", "fanlight", "urn"].includes(t[0]),
  );
  i.solids = [];
  for (const e of [-1, 1]) {
    if (!royal)
      for (const k of [0, 1]) {
        hall.things.push(["palm", x + e * (2.4 + k * 1.45), c + 0.66, 0, { h: [3.6, 4.9][k], seed: k + 3 }]);
        upper.things.push(["plant", x + e * (2 + k * 1.25), c + 1.6, 0, { h: 1.55, seed: k + 4 }]);
      }
    upper.things.push(["sconce", x + e * (w + 1.4), c + 0.06, 0, { y: 2.7 }]);
    hall.things.push([
      "sofa",
      x + e * 4.15,
      z + 2.35,
      (-e * Math.PI) / 2,
      { paint: seen(royal ? "#15494a" : "#668b74"), second: seen("#eac47a"), w: 3.2 },
    ]);
    for (const v of [-1, 1]) i.solids.push([x + e * w, z + v * l, 0.34, 0.34, hall.high, 0, hall.y]);
  }
  for (const side of ["n", "e", "w"] as const)
    if (!upper[side]?.some((o) => o.kind !== "window"))
      upper[side] = [
        {
          kind: "window",
          at: side === "n" ? x : z,
          w: 8,
          foot: 0.55,
          high: upper.high - 0.55,
          style: royal ? "jali" : "steel",
        },
      ];
  hall.lamps = [
    { x, y: 5.3, z, reach: 10, hue: [1.3, 0.86, 0.45] },
    { x, y: 3.4, z: c + 2, reach: 6, hue: [1.4, 0.76, 0.36] },
  ];
  upper.lamps = [{ x, y: 2, z, reach: 11, hue: royal ? [1, 0.68, 0.38] : [0.62, 0.91, 0.86] }];
  if (royal) {
    hall.things.push(["fanlight", x, c + 0.06, 0, { w: 8, y: 1.35, paint: seen("#136061"), n: 17 }]);
    i.floors = [];
    for (let n = 0; n < 4; n++)
      i.floors.push([x, c + 2.1 - n * 0.19, 3.55 - n * 0.22, 2.1 - n * 0.19, 0, hall.y + 0.24 * (n + 1)]);
    hall.things = hall.things.map((t) =>
      t[0] === "throne"
        ? ["throne", x, c + 1.65, 0, { ...t[4], paint: seen("#e4ac4c"), second: seen("#104541"), y: 0.96 }]
        : t,
    );
  }
  return i;
}
