import * as THREE from "three";
import type { VehicleControlState, VehicleState, VehicleTuning } from "../state";

const TMP_FORWARD = new THREE.Vector3();
const TMP_RIGHT = new THREE.Vector3();
const TMP_V = new THREE.Vector3();
const TMP_STABLE = new THREE.Vector3();

function clamp(x: number, a: number, b: number) {
  return Math.max(a, Math.min(b, x));
}

function approach(current: number, target: number, rate01: number) {
  const t = clamp(rate01, 0, 1);
  return current + (target - current) * t;
}

function wrapAngleRadians(a: number) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

/**
 * Lightweight “driving feel” controller:
 * - forward speed integrates from throttle/brake
 * - heading changes via steer angle scaled by speed (bicycle-ish)
 * - lateral slip is damped via grip, and yaw is stabilized
 *
 * This is not a rigid-body solver; it's tuned for stable arcade-sim feel in a city.
 */
export class VehicleController {
  yawVelocity = 0;
  traction = 1;
  condition = 1;
  readonly tuning: VehicleTuning;

  constructor(tuning: VehicleTuning) {
    this.tuning = tuning;
  }

  step(state: VehicleState, input: VehicleControlState, dt: number) {
    const t = this.tuning;
    const safeDt = Math.max(0, Math.min(dt, 1 / 20));

    // --- Steering (smooth) ---
    const targetSteer = clamp(input.steer, -1, 1) * t.maxSteerAngle;
    state.steerAngle = approach(state.steerAngle, targetSteer, 1 - Math.pow(1 - t.steerResponsiveness, safeDt * 60));

    // --- Longitudinal acceleration ---
    const throttle = clamp(input.throttle, 0, 1);
    const brake = clamp(input.brake, 0, 1);

    let signedSpeed = state.speed;

    if (throttle > 0) {
      if (signedSpeed < -0.5) {
        signedSpeed = Math.min(0, signedSpeed + brake * t.brakeDecel * safeDt + throttle * t.brakeDecel * 0.8 * safeDt);
      }
      signedSpeed += throttle * t.accel * this.condition * this.traction * safeDt;
    }

    if (brake > 0) {
      if (signedSpeed > 0.5) {
        signedSpeed = Math.max(0, signedSpeed - brake * t.brakeDecel * safeDt);
      } else {
        signedSpeed -= brake * t.reverseAccel * safeDt;
      }
    }

    if (input.handbrake) {
      const handbrakeDecel = t.brakeDecel * 0.85 * safeDt;
      if (signedSpeed > 0) signedSpeed = Math.max(0, signedSpeed - handbrakeDecel);
      else if (signedSpeed < 0) signedSpeed = Math.min(0, signedSpeed + handbrakeDecel);
    }

    if (throttle === 0 && brake === 0) {
      const coast = t.rollDecel * safeDt;
      if (signedSpeed > 0) signedSpeed = Math.max(0, signedSpeed - coast);
      else if (signedSpeed < 0) signedSpeed = Math.min(0, signedSpeed + coast);
    }

    state.speed = clamp(signedSpeed, -t.maxReverseSpeed, t.maxSpeed*this.condition);

    // --- Heading update (speed-scaled yaw rate) ---
    // Reduce steer at low speed to avoid twitch, and at high speed to avoid instant spins
    const speed01 = clamp(Math.abs(state.speed) / Math.max(1, t.maxSpeed), 0, 1);
    const yawRate = state.steerAngle * state.speed * .19 / (1 + speed01 * 1.6);
    this.yawVelocity = approach(this.yawVelocity, yawRate * (input.handbrake ? 1.32 : 1),
      1-Math.exp(-safeDt*8*this.traction));
    state.yaw = wrapAngleRadians(state.yaw + this.yawVelocity * safeDt);

    // --- Velocity composition (forward + damped lateral slip) ---
    TMP_FORWARD.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
    TMP_RIGHT.set(TMP_FORWARD.z, 0, -TMP_FORWARD.x).normalize();

    // Project current velocity into local frame
    const vF = state.velocity.dot(TMP_FORWARD);
    const vR = state.velocity.dot(TMP_RIGHT);

    // Target forward velocity tries to match signed speed
    const targetVF = state.speed;

    // Lateral slip decays with grip; more slip on handbrake
    const grip = clamp(t.grip * this.traction * (input.handbrake ? 0.18 : 1), 0.05, 0.98);
    const targetVR = vR * (1 - grip);

    const newVF = approach(vF, targetVF, clamp(safeDt * 8, 0, 1));
    const newVR = approach(vR, targetVR, clamp(safeDt * 10, 0, 1));

    // Recompose world velocity
    TMP_V.copy(TMP_FORWARD).multiplyScalar(newVF).addScaledVector(TMP_RIGHT, newVR);

    // Yaw stability dampens any residual sideways drift when not steering hard
    const stability = clamp(t.yawStability * (1 - Math.abs(input.steer) * 0.35), 0, 1);
    TMP_STABLE.copy(TMP_FORWARD).multiplyScalar(newVF);
    TMP_V.lerp(TMP_STABLE, clamp(stability * safeDt * this.traction * (input.handbrake ? .25 : 4), 0, 1));

    state.velocity.copy(TMP_V);

    // --- Integrate position ---
    state.position.addScaledVector(state.velocity, safeDt);
    state.position.y = 1.5; // clamp to ground plane for now
  }
}

