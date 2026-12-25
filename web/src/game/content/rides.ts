import { PALETTE } from "@/lib/city/palette";
import { PARKED } from "@/lib/city/placeLayout";
import { CAR_GAME_CONFIGS, CAR_VARIANTS, streetTuning, type CarVariant, type StreetSpec } from "./cars";
import { fleet, profiles, trafficModel } from "./vehicleShapes";

/**
 * Everything on wheels that a person can get into and drive: the six cars of the garage,
 * and what else stands at the kerb or passes in traffic. `Ride` names one, `shapeOf` says
 * how large it is, how it drives and where its driver sits.
 */
export type Service = "police" | "van" | "ambulance" | "lorry" | "tipper" | "motorbike" | "rickshaw";
export type Body = CarVariant | Service;
/** `look` picks one of the paintings of a lorry, a motorbike or a rickshaw. Without a paint, a car wears the one you gave it in the garage. */
export interface Ride { body: Body; paint?: string; look?: number }
export interface Shape {
  label: string;
  /** The garage car whose dashboard, glass and seat it shares. Lorries and two and three wheelers have none. */
  base: CarVariant | null;
  /** Half width, half length, height. */
  size: [number, number, number];
  spec: StreetSpec;
  tyre: number;
  /** How far behind it the camera hangs, and how high it looks. */
  reach: number; high: number;
  /** Where the driver's eye is, when it has no dashboard of its own. */
  eye?: [number, number, number];
  /** From that eye, everything behind this line is left out. Without it the whole vehicle stays in sight. */
  cut?: number;
  /** Where the rider sits in the open: right, up, back, and the pose (see People.tsx). */
  rider?: [number, number, number, number];
  /** Two wheels lean into the bend, up to this angle. */
  tilt?: number;
}

const SPEC: Record<Service, StreetSpec> = {
  police: {
    mass: 1720, maxSpeed: 35, accel: 13.4, brakeDecel: 22, rollDecel: 2.2, reverseAccel: 6, maxReverseSpeed: 10,
    maxSteerAngle: 0.84, steerRate: 11, grip: 21, driven: 0.72, looseness: 0.5, agility: 9.4, offroad: 0.3,
    frailty: 0.6, lean: 1, spring: 104, layout: "Rear", character: "The taxi's sister with a bigger engine and firmer springs.",
  },
  van: {
    mass: 2700, maxSpeed: 23, accel: 6.8, brakeDecel: 13.5, rollDecel: 2.8, reverseAccel: 4.4, maxReverseSpeed: 7,
    maxSteerAngle: 0.82, steerRate: 7, grip: 13.6, driven: 0.7, looseness: 0.3, agility: 5.4, offroad: 0.34,
    frailty: 0.5, lean: 1.9, spring: 56, layout: "Front", character: "Tall and top-heavy. Slow down before the bend.",
  },
  ambulance: {
    mass: 2850, maxSpeed: 29, accel: 8.8, brakeDecel: 16, rollDecel: 2.6, reverseAccel: 5, maxReverseSpeed: 8,
    maxSteerAngle: 0.84, steerRate: 8, grip: 15.4, driven: 0.76, looseness: 0.3, agility: 6.2, offroad: 0.4,
    frailty: 0.5, lean: 1.6, spring: 66, layout: "Rear", character: "A van in a hurry.",
  },
  lorry: {
    mass: 4600, maxSpeed: 19, accel: 4.6, brakeDecel: 10.5, rollDecel: 1.7, reverseAccel: 3.2, maxReverseSpeed: 5,
    maxSteerAngle: 0.8, steerRate: 4.6, grip: 11.6, driven: 0.8, looseness: 0.2, agility: 4, offroad: 0.55,
    frailty: 0.2, lean: 1.5, spring: 44, layout: "Rear", character: "Slow to start, slower to stop. Nothing argues with it.",
  },
  tipper: {
    mass: 5200, maxSpeed: 17, accel: 4.2, brakeDecel: 10, rollDecel: 1.8, reverseAccel: 3, maxReverseSpeed: 5,
    maxSteerAngle: 0.8, steerRate: 4.4, grip: 11.4, driven: 0.86, looseness: 0.2, agility: 3.8, offroad: 0.8,
    frailty: 0.16, lean: 1.3, spring: 42, layout: "Rear", character: "Built for the quarry road.",
  },
  motorbike: {
    mass: 260, maxSpeed: 31, accel: 14, brakeDecel: 19, rollDecel: 2.4, reverseAccel: 2.6, maxReverseSpeed: 3,
    maxSteerAngle: 0.96, steerRate: 12, grip: 20, driven: 0.86, looseness: 0.4, agility: 12, offroad: 0.3,
    frailty: 1.7, lean: 1, spring: 120, layout: "Rear", character: "Light, quick and thin. It fits where no car does.",
  },
  rickshaw: {
    mass: 620, maxSpeed: 15, accel: 6.6, brakeDecel: 12, rollDecel: 2.8, reverseAccel: 3.6, maxReverseSpeed: 5,
    maxSteerAngle: 1.12, steerRate: 12, grip: 13.6, driven: 0.72, looseness: 0.3, agility: 9, offroad: 0.2,
    frailty: 1.3, lean: 1.5, spring: 74, layout: "Rear", character: "Turns on a coin and rattles all the way.",
  },
};
const of = (id: CarVariant): Pick<Shape, "base" | "size" | "tyre"> => ({ base: id, size: [profiles[id][0]!, profiles[id][1]!, profiles[id][3]!], tyre: profiles[id][8]! });
const MADE: Record<Service, Shape> = {
  police: { ...of("cm4"), label: "Police car", spec: SPEC.police, reach: 14.4, high: 1.8 },
  van: { ...of("cm6"), label: "Delivery van", size: [2.15, 5.2, 4.7], spec: SPEC.van, reach: 17, high: 2.5 },
  ambulance: { ...of("cm6"), label: "Ambulance", size: [2.15, 5.2, 4.7], spec: SPEC.ambulance, reach: 17, high: 2.5 },
  lorry: { base: null, label: "Painted lorry", size: [2.3, 6.15, 6], spec: SPEC.lorry, tyre: 0.92, reach: 21, high: 3.3, eye: [-0.55, 3.35, -3.5], cut: -4.46 },
  tipper: { base: null, label: "Tipper lorry", size: [2.3, 6.15, 5], spec: SPEC.tipper, tyre: 0.92, reach: 20, high: 3, eye: [-0.55, 3.35, -3.5], cut: -4.46 },
  motorbike: { base: null, label: "Motorbike", size: [0.62, 1.7, 2.4], spec: SPEC.motorbike, tyre: 0.56, reach: 10.5, high: 1.5, eye: [0, 2.2, 0.62], rider: [0, 0.76, 0.3, 9], tilt: 0.52 },
  rickshaw: { base: null, label: "Auto rickshaw", size: [1.32, 2.7, 3.6], spec: SPEC.rickshaw, tyre: 0.48, reach: 12.5, high: 1.8, eye: [0, 2.2, -0.72], rider: [0, 0.44, -0.42, 10] },
};
const cars = Object.fromEntries(CAR_VARIANTS.map((id): [CarVariant, Shape] => [id, { ...of(id), label: CAR_GAME_CONFIGS[id].label, spec: streetTuning(id), reach: 14.4, high: 1.8 }])) as Record<CarVariant, Shape>;
const isCar = (body: Body): body is CarVariant => body in cars;
export const shapeOf = (ride: Ride | null, own: CarVariant): Shape => (!ride ? cars[own] : isCar(ride.body) ? cars[ride.body] : MADE[ride.body]);
export const BODIES: Body[] = [...CAR_VARIANTS, ...(Object.keys(MADE) as Service[])];
/** The car of the garage it counts as, for whoever only knows those. */
export const baseOf = (ride: Ride): CarVariant => (isCar(ride.body) ? ride.body : MADE[ride.body].base ?? "cm4");
export const service = (ride: Ride): Service | null => (isCar(ride.body) ? null : ride.body);
export { isCar };

const tins = PALETTE.carPaints, tin = (id: CarVariant, more: number) => tins[(profiles[id][9]! + more) % tins.length]!;
/** Paint of a car at the kerb: every body stands there in two colours. */
export const kerbPaint = (id: CarVariant, second: boolean) => tin(id, second ? 4 : 1);
/** Paint of a car in traffic. Taxis are always yellow. */
export const roadPaint = (id: CarVariant, second: boolean) => tin(id, second && id !== "cm4" ? 3 : 0);

const KERB: Record<number, Ride> = {
  [PARKED.motorbike]: { body: "motorbike", look: 0 }, [PARKED.motorbike2]: { body: "motorbike", look: 1 },
  [PARKED.van]: { body: "van" }, [PARKED.ambulance]: { body: "ambulance" }, [PARKED.police]: { body: "police" },
  [PARKED.rickshaw]: { body: "rickshaw", look: 0 }, [PARKED.rickshaw2]: { body: "rickshaw", look: 1 },
  [PARKED.lorry]: { body: "lorry", look: 0 }, [PARKED.tipper]: { body: "tipper" },
};
/** What stands at the kerb, by its number in PARKED. */
export function kerbRide(model: number): Ride {
  const id = fleet[model >> 1];
  return KERB[model] ?? { body: id!, paint: kerbPaint(id!, model % 2 === 1) };
}
/** What drives past, by its trade and its number. It has to match Fleet in Coachwork.tsx. */
export function roadRide(role: string, id: number): Ride {
  switch (role) {
    case "scooter": return { body: "motorbike", look: id % 3 };
    case "rickshaw": return { body: "rickshaw", look: id % 3 };
    case "truck": return { body: "lorry", look: id % 2 };
    case "construction": return { body: "tipper" };
    case "ambulance": case "police": return { body: role };
    case "delivery": return { body: "van" };
  }
  const car = trafficModel(role, id);
  return { body: car, paint: roadPaint(car, Math.floor(id / 5) % 2 === 1) };
}
