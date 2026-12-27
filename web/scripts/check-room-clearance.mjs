import { INSIDES } from "@/lib/city/genesis/inside";
import { footprint, SIDES, wallLine, passable, WALL } from "@/lib/city/genesis/inside/plan";
const { abs, cos, sin } = Math;
function overlaps([x, z, w, d, t], [a, b, u, v, r]) {
  for (const q of [t, t + Math.PI / 2, r, r + Math.PI / 2]) {
    const reach = w * abs(cos(q - t)) + d * abs(sin(q - t)) + u * abs(cos(q - r)) + v * abs(sin(q - r));
    if (abs((x - a) * cos(q) - (z - b) * sin(q)) >= reach - 0.04) return false;
  }
  return true;
}
let errors = 0;
for (const [key, inside] of Object.entries(INSIDES)) {
  const report = (room, text) => {
    errors++;
    console.error(key, room.key, text);
  };
  for (const room of inside.rooms) {
    const parts = [];
    for (const item of room.things ?? []) {
      const size = footprint(item);
      if (!size) continue;
      const [name, x, z, t = 0, o] = item,
        y = o?.y ?? 0,
        box = [x, z, size[0], size[1], t];
      for (const other of parts)
        if (y < other.top && y + size[2] > other.y && overlaps(box, other.box))
          report(room, name + " intersects " + other.name);
      parts.push({ name, box, y, top: y + size[2] });
    }
    for (const side of SIDES)
      for (const o of room[side] ?? []) {
        if (!passable(o)) continue;
        const l = wallLine(room.box, side);
        const at = l.at - l.out * 0.54;
        const box = l.along ? [o.at, at, 0.64, 0.54, 0] : [at, o.at, 0.54, 0.64, 0];
        for (const part of parts)
          if (part.y < 2 && overlaps(box, part.box)) report(room, side + " blocked by " + part.name);
        if (key === "sixteen") continue;
        const opposite = { n: "s", s: "n", w: "e", e: "w" }[side];
        const aligned = inside.rooms.some(
          (r) =>
            r.y === room.y &&
            abs(wallLine(r.box, opposite).at - l.at - l.out * WALL) < 0.001 &&
            r[opposite]?.some((p) => p.at === o.at && p.w === o.w && p.kind === o.kind),
        );
        if (!aligned) report(room, "unmatched opening " + side);
      }
  }
}
console.log(errors, "clearance faults");
process.exitCode = errors ? 1 : 0;
