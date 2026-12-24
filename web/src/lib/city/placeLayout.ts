import type { Species } from "@/ink/nature/trees";
import type { PropKind } from "./dressing";

/**
 * How a special place is laid out: what is solid, where people stroll, which trees
 * shade it and what stands about. Every position is in the place's own coordinates:
 * the middle is 0, the front looks along +z. There is one file per place in
 * lib/city/layouts, and the buildings themselves are drawn in ink/build/places.
 */
export type Place = {
  /** Solid things: x, z, half width, half depth, height, turn, height of the foot. */
  solids: [number, number, number, number, number, number?, number?][];
  /** Floors above the ground to walk and drive on: x, z, half width, half depth, turn, height in the middle, climb from -z to +z. */
  floors?: [number, number, number, number, number, number, number?][];
  /** Paths people walk up and down. */
  strolls: [number, number][][];
  /** Trees: kind, x, z, height, spread. */
  trees: [Species, number, number, number, number?][];
  /** Small things: kind, x, z, turn, height of the foot. */
  props: [PropKind, number, number, number, number?][];
  /** Parked vehicles: model (see PARKED), x, z, turn, height of the ground under it if it stands on a lift. */
  cars: [number, number, number, number, number?][];
  /** Chimneys and stoves: x, y, z, size. */
  smoke?: [number, number, number, number][];
  /** Lamps that flash: x, y, z, colour (0 blue, 1 red, 2 amber). */
  blink?: [number, number, number, 0 | 1 | 2][];
  /** Room kept clear of roadside walls and poles, as a distance from the middle. */
  clear?: number;
};
/** Numbers of the vehicles that can stand at the kerb. Cars come in two paints each. */
export const PARKED = { taxi: 0, hatch: 2, jeep: 4, saloon: 6, racer: 8, coupe: 10, motorbike: 12, van: 13, rickshaw: 14, rickshaw2: 15, motorbike2: 16, lorry: 17, tipper: 18, ambulance: 19, police: 20 } as const;
export const V = PARKED, Q = Math.PI / 2;
/** A row of the same vehicle, each parked a little differently. */
export const row = (model: number, x: number, z: number, turn: number, n: number, step: number): Place["cars"] => Array.from({ length: n }, (_, i) => [i % 2 ? (model === V.motorbike ? V.motorbike2 : model) : model, x + i * step, z, turn + ((i * 37) % 7 - 3) * 0.02]);
