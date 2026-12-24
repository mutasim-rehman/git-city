import { V, type Place } from "../placeLayout";
import { BAYS, COURT, GATES, type Bay } from "./drive";
import { GARDENS } from "./hill";
import { beside, facing, flanks } from "./roadside";

/**
 * The places along Founder's Drive where a car can stop: the arrival garden at the foot, three
 * look-outs, the court before the palace gates and the gatehouse itself. What is solid and what
 * stands about is listed here. The drawings are in ink/build/genesis/stops.ts.
 */
const { atan2, cos, hypot, sin } = Math;
export type Stop = { id: string; x: number; y: number; z: number; yaw: number; place: Place };
export const flankOf = (b: Bay) => flanks().find((f) => f.road.id === "founders" && f.side === b.side)!;
/** The edge of a look-out: how far the paving reaches at a place along it. Its corners are cut. */
export const depthAt = (b: Bay, s: number) => b.deep - 4.5 * Math.max(0, 1 - (b.half - Math.abs(s - b.s)) / 5);
/** The line of the parapet round a look-out, from one end of the road to the other. */
export const rimOf = (b: Bay) => { const f = flankOf(b), n = Math.round((b.half * 2 - 10) / 3.6), a = b.s - b.half + 0.5, z = b.s + b.half - 0.5, line: [number, number][] = [[a, 3.2], [a, b.deep - 4.5]]; for (let i = 0; i <= n; i++) line.push([a + 4.5 + ((z - a - 9) * i) / n, b.deep - 0.5]); line.push([z, b.deep - 4.5], [z, 3.2]); return line.map(([s, o]) => beside(f, s, o)); };

/** The two gardens at the foot: the wall with the name on the right, the gate lodge on the left. Both stand on level ground. */
const [SIGN, LODGE] = GARDENS.map(([x, z, y, yaw, w, d]) => ({ x, y, z, yaw, w, d }));
export const FOOT = { sign: SIGN!, lodge: LODGE! };

/** World coordinates seen from a stop. */
const seenFrom = (o: { x: number; z: number; yaw: number }, x: number, z: number): [number, number] => { const c = cos(o.yaw), s = sin(o.yaw), u = x - o.x, v = z - o.z; return [c * u - s * v, s * u + c * v]; };
/** A turn that points a car along the road, uphill or downhill. */
function ahead(b: Bay, s: number, way: 1 | -1) { const f = flankOf(b), a = beside(f, s - 1, 2), c = beside(f, s + 1, 2); return atan2((a[0] - c[0]) * way, (a[2] - c[2]) * way); }

function lookout(b: Bay): Stop {
  const f = flankOf(b), [x, y, z] = beside(f, b.s, b.deep / 2), yaw = facing(f, b.s), me = { x, z, yaw }, at = (s: number, out: number) => { const [u, , v] = beside(f, s, out); return seenFrom(me, u, v); }, line = rimOf(b);
  const cars: Place["cars"] = ({ pond: [[V.hatch, 309, 3.1, -1], [V.rickshaw, 328, 3, -1]], city: [[V.saloon + 1, 731, 3.3, 1], [V.jeep, 742.5, 3.4, 1], [V.motorbike, 758, 3, 1]], falls: [[V.jeep + 1, 1147, 3.2, -1], [V.motorbike2, 1166, 3, -1]] } as Record<string, [number, number, number, 1 | -1][]>)[b.name]!.map(([model, s, out, way]) => { const [u, v] = at(s, out); return [model, u, v, ahead(b, s, way) - yaw + 0.03]; });
  const props: Place["props"] = ({ pond: [["bin", 303, 10], ["pots", 332.6, 9]], city: [["chai", 728, 9.4], ["bin", 733.4, 13.4], ["bikes", 762.4, 9.6]], falls: [["bin", 1170, 10], ["pots", 1141.5, 9.4]] } as Record<string, ["bin" | "pots" | "chai" | "bikes", number, number][]>)[b.name]!.map(([kind, s, out]) => { const [u, v] = at(s, out); return [kind, u, v, facing(f, s) - yaw]; });
  return { id: "stop-" + b.name, x, y, z, yaw, place: {
    solids: line.slice(1).map((q, i) => { const p = line[i]!, [u, v] = seenFrom(me, (p[0] + q[0]) / 2, (p[2] + q[2]) / 2); return [u, v, 0.34, hypot(q[0] - p[0], q[2] - p[2]) / 2 + 0.1, 1.7, atan2(q[0] - p[0], q[2] - p[2]) - yaw, Math.min(p[1], q[1]) - y - 0.1]; }),
    strolls: [], trees: [], props, cars,
  } };
}
let made: Stop[] | null = null;
export const stops = (): Stop[] => (made ??= [
  { id: "stop-sign", ...FOOT.sign, place: { solids: [[0, -0.4, 9.2, 0.9, 5], [-9.6, -0.4, 1.3, 1.3, 9], [0, 3.1, 7.4, 1.5, 0.8]], strolls: [], trees: [["palm", -7, -5, 15], ["palm", 3.4, -5.8, 17], ["palm", 9.4, -3.6, 13.4], ["bougain", 7, -2.6, 3.4], ["bougain", -3, -2.8, 3], ["blossom", 11.4, 1.6, 6.4]], props: [], cars: [] } },
  { id: "stop-lodge", ...FOOT.lodge, place: { solids: [[0, 0, 2.5, 2.5, 6]], strolls: [], trees: [["flame", -7, -5.6, 11], ["cypress", 5.4, -3.4, 8.4], ["cypress", 7.6, -1.6, 7.2]], props: [["pots", 3.7, 2.4, 0.4], ["bench", -4.4, 1.6, 0.5]], cars: [] } },
  ...BAYS.map(lookout),
  { id: "stop-court", x: COURT.x, y: COURT.y, z: COURT.z, yaw: 0, place: { solids: Array.from({ length: 11 }, (_, i) => { const a = 0.36 + (i / 10) * 2.36, r = COURT.r - 0.6; return [cos(a) * r, sin(a) * r, 0.34, 2.9, 1.7, -a]; }), strolls: [], trees: [], props: [["bench", 6.6, 19.4, Math.PI - 0.3], ["bench", -6.4, 19.4, Math.PI + 0.3]], cars: [[V.saloon, 15.2, 13.2, 2.44], [V.coupe, -14.2, -12.6, -0.7]] } },
  { id: "stop-gates", ...GATES, place: { solids: [[-7.9, 0, 1.7, 3.4, 14.6], [7.9, 0, 1.7, 3.4, 14.6], [-12.3, 0, 2.7, 2.7, 20], [12.3, 0, 2.7, 2.7, 20], [0, 0, 9.6, 3.4, 9, 0, 11.6], [-22.4, 0, 7.6, 0.95, 9], [19.5, 0, 4.4, 3.2, 8.6]], strolls: [], trees: [], props: [], cars: [] } },
]);
