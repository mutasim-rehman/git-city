import * as THREE from "three";

export type VehicleControlState = {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1 (left..right)
  handbrake: boolean;
};

export type VehicleTuning = {
  maxSpeed: number; // units/s
  maxReverseSpeed: number; // units/s
  accel: number; // units/s^2
  reverseAccel: number; // units/s^2
  brakeDecel: number; // units/s^2
  rollDecel: number; // units/s^2 (coast)
  maxSteerAngle: number; // radians
  steerRate: number; // how fast the front wheels answer the wheel, per second
  grip: number; // sideways pull the tyres hold on dry road, units/s^2
  driven: number; // share of that grip the driven wheels can use, 0..1
  looseness: number; // 0 front-wheel drive (runs wide) .. 1 rear-wheel drive (slides)
  agility: number; // how fast the body follows the steering, per second
  offroad: number; // 0 road tyres .. 1 built for mud and rock
};

export type VehicleState = {
  position: THREE.Vector3;
  yaw: number; // radians, heading around Y
  velocity: THREE.Vector3; // world space, y ignored
  speed: number; // signed forward speed (units/s)
  steerAngle: number; // current steer angle (radians)
};

export type PlayerState = {
  vehicle: VehicleState;
};

export type GameState = {
  player: PlayerState;
};

export function createDefaultVehicleState(pos: THREE.Vector3, yaw: number): VehicleState {
  return {
    position: pos.clone(),
    yaw,
    velocity: new THREE.Vector3(0, 0, 0),
    speed: 0,
    steerAngle: 0,
  };
}

export const DEFAULT_VEHICLE_TUNING: VehicleTuning = {
  maxSpeed: 140,
  maxReverseSpeed: 32,
  accel: 65,
  reverseAccel: 34,
  brakeDecel: 95,
  rollDecel: 18,
  maxSteerAngle: 0.55,
  steerRate: 10,
  grip: 19,
  driven: 0.65,
  looseness: 0.5,
  agility: 8.5,
  offroad: 0.3,
};

