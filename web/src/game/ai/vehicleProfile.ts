import type { TrafficRole } from "./NpcTraffic";
import { streetTuning } from "../content/cars";
import { fleet, profiles } from "../content/vehicleShapes";

// Dimensions are half-width, half-length and full height, matching the wheel
// envelopes and bodywork built by buildServiceVehicle in Coachwork.tsx.
const service = {
  ambulance: [1.43, 3.21, 3.09, 3050],
  police: [1.35, 2.98, 2.21, 1440],
  delivery: [1.42, 3.11, 3.05, 2440],
  truck: [1.6, 3.55, 3.23, 6100],
  construction: [1.6, 3.55, 3.23, 7200],
  scooter: [.36, 1.47, 2.21, 210],
} as const;

export function vehicleProfile(role: TrafficRole, id: number) {
  if (role !== "private" && role !== "taxi") {
    const [w, d, h, mass] = service[role];
    return { model: role, w, d, h, mass } as const;
  }
  const model = fleet[role === "taxi" ? 0 : 1 + id % (fleet.length - 1)];
  const [w, d, , h] = profiles[model];
  return { model, w, d, h, mass: streetTuning(model).mass } as const;
}
