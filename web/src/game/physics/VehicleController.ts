import type { VehicleControlState, VehicleState, VehicleTuning } from "../state";

function clamp(x: number, a: number, b: number) {
  return Math.max(a, Math.min(b, x));
}

function wrapAngleRadians(a: number) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

/** Cars are drawn at about twice life size, so gravity is doubled to match. */
export const GRAVITY = 19.6;

/**
 * Momentum-based handling. The velocity vector is the truth: the car can point
 * one way and travel another. The tyres have one budget of grip. Steering, power
 * and hills all spend from it, and when it runs out the car slides.
 */
export class VehicleController {
  yawVelocity = 0;
  /** Surface grip, 1 on dry tarmac. */
  traction = 1;
  condition = 1;
  /** Rise of the ground per unit travelled along world x and z. */
  slopeX = 0;
  slopeZ = 0;
  /** True while the wheels are off the ground. */
  airborne = false;
  /** Angle between heading and travel, in radians. Positive slides left. */
  slip = 0;
  /** How hard the tyres are sliding, 0 to 1. Drives smoke, marks and camera. */
  slide = 0;
  /** 1 straight after a heavy hit, fading to 0. Shaken tyres hold less. */
  stun = 0;
  /** Accelerations felt by the body, in units/s². Drive the suspension. */
  surge = 0;
  sway = 0;
  /** Driven wheels turning faster than the road, 0 to 1. */
  spinning = 0;
  readonly tuning: VehicleTuning;

  constructor(tuning: VehicleTuning) {
    this.tuning = tuning;
  }

  reset() {
    this.yawVelocity = this.slip = this.slide = this.surge = this.sway = 0;
    this.stun = this.spinning = this.slopeX = this.slopeZ = 0;
    this.airborne = false;
  }

  /** Grip left on this surface once the car's off-road ability is counted. */
  get hold() {
    // Road tyres lose more than their share on grass and mud. All-terrain ones keep most.
    return Math.max(this.traction * 0.55, this.traction + (1 - this.traction) * (this.tuning.offroad * 1.2 - 0.5));
  }

  step(state: VehicleState, input: VehicleControlState, dt: number) {
    const t = this.tuning;
    const h = clamp(dt, 0, 1 / 20);
    if (h === 0) return;
    const throttle = clamp(input.throttle, 0, 1);
    const brake = clamp(input.brake, 0, 1);
    this.stun = Math.max(0, this.stun - h * 1.35);

    // Split travel into forward and sideways, relative to the car.
    let sin = Math.sin(state.yaw),
      cos = Math.cos(state.yaw);
    let forward = -state.velocity.x * sin - state.velocity.z * cos;
    let left = -state.velocity.x * cos + state.velocity.z * sin;
    const before = forward;
    const pace = Math.abs(forward);
    const speed01 = clamp(pace / Math.max(1, t.maxSpeed), 0, 1);

    // On a slope the wheels press less, and gravity pulls the car downhill.
    const upright = 1 / (1 + this.slopeX ** 2 + this.slopeZ ** 2);
    const hold = this.hold;
    const budget = t.grip * hold * Math.sqrt(upright) * (1 - 0.72 * this.stun);
    const pullX = -this.slopeX * GRAVITY * upright,
      pullZ = -this.slopeZ * GRAVITY * upright;
    const pullForward = -pullX * sin - pullZ * cos,
      pullLeft = -pullX * cos + pullZ * sin;
    const braced = Math.min(Math.abs(pullLeft), budget * 0.9);

    // Steering winds on quickly and unwinds faster, so corrections feel sharp.
    const target = clamp(input.steer, -1, 1) * t.maxSteerAngle;
    const unwinding = Math.abs(target) < Math.abs(state.steerAngle) || target * state.steerAngle < 0;
    state.steerAngle += (target - state.steerAngle) * (1 - Math.exp(-h * t.steerRate * (unwinding ? 1.5 : 1)));

    let spinning = 0;
    if (!this.airborne) {
      if (throttle > 0) {
        if (forward < -0.5) forward += throttle * Math.min(t.brakeDecel, budget) * h;
        else {
          // Low gear pulls hardest. Only the driven wheels can put it down.
          const engine = throttle * t.accel * (1 - 0.6 * speed01 * speed01) * (1 + t.offroad * 0.7 * (1 - speed01)) * this.condition;
          const driven = budget * t.driven;
          forward += Math.min(engine, driven) * h;
          spinning = clamp((engine - driven) / Math.max(1, engine), 0, 1);
        }
      }
      if (brake > 0) {
        if (forward > 0.5) forward = Math.max(0, forward - brake * Math.min(t.brakeDecel, budget) * h);
        else forward -= brake * Math.min(t.reverseAccel, budget * t.driven) * h;
      }
      if (input.handbrake) {
        // Locked rear wheels scrub less speed while the car is sideways.
        const drag = Math.min(budget, Math.max(10, t.brakeDecel * 0.62)) * (1 - 0.55 * this.slide) * h;
        forward = Math.sign(forward) * Math.max(0, Math.abs(forward) - drag);
      }
      if (throttle === 0 && brake === 0) {
        const drag = (t.rollDecel * (0.55 + 0.75 * speed01) + (1 - hold) * 2.6) * h;
        forward = Math.sign(forward) * Math.max(0, Math.abs(forward) - drag);
      }
      // A parked car stays put until the hill is steeper than its tyres can hold.
      const resting = throttle === 0 && Math.abs(forward) < 0.45 && Math.hypot(pullForward, pullLeft) < budget * 0.92;
      if (resting && brake === 0) {
        forward = 0;
        if (Math.abs(left) < 0.3) left = 0;
      } else if (!input.handbrake || Math.abs(pullForward) > budget * 0.8) forward += pullForward * h;
      // The tyres hold the car on a bank as far as they can. The rest slides.
      left += (pullLeft - Math.sign(pullLeft) * braced) * h;
    }

    // How fast the driver is asking the car to turn, and how fast grip allows.
    // Power held into a slide keeps it going, most of all when the rear drives.
    const into = clamp(-input.steer * Math.sign(this.slip), 0, 1);
    const powered = clamp(this.slide * 1.5, 0, 1) * throttle * into * t.looseness;
    const grip = Math.max(budget * 0.1, budget - braced) * (input.handbrake ? 0.3 : 1 - 0.62 * powered);
    if (!this.airborne) {
      let turn = (state.steerAngle * forward * 0.19) / (1 + speed01 * 1.6);
      if (input.handbrake) turn *= 1.55;
      else {
        // Front-drive cars run wide under power. Rear-drive cars tuck in.
        const push = 1 - throttle * (0.5 - t.looseness) * 0.3;
        const most = (budget * (1.12 + 0.55 * powered) * push) / Math.max(4, pace);
        turn = clamp(turn, -most, most);
      }
      // Tyres trail behind the direction of travel. This is what catches a slide.
      const catching = this.slip * (input.handbrake ? 0.7 : 2.4 - 1.75 * powered) * clamp(pace / 7, 0, 1);
      const settle = 1 - Math.exp(-h * (input.handbrake ? 5.5 : t.agility) * (1 - 0.88 * this.stun));
      this.yawVelocity += (turn + catching - this.yawVelocity) * settle;
    } else this.yawVelocity *= Math.exp(-h * 0.35);
    this.yawVelocity = clamp(this.yawVelocity, -5.5, 5.5);
    state.yaw = wrapAngleRadians(state.yaw + this.yawVelocity * h);

    // The car has turned but its momentum has not: measure travel again.
    const turned = this.yawVelocity * h,
      c = Math.cos(turned),
      s = Math.sin(turned);
    const kept = forward * c + left * s;
    left = left * c - forward * s;
    forward = kept;

    if (!this.airborne) {
      // Grip removes sideways travel up to a limit. Beyond it, the car slides.
      const wanted = Math.abs(left) * (1 - Math.exp(-h * 16));
      const pull = Math.min(wanted, grip * h);
      const scrub = Math.sign(left) * pull;
      left -= scrub;
      // Part of the momentum saved from the slide carries the car forward.
      if (pace > 3) forward += Math.sign(forward) * pull * Math.min(0.5, Math.abs(this.slip)) * 0.8;
      this.sway = -scrub / h;
    } else this.sway = 0;

    // Gravity may carry the car past its engine's top speed, but air drag wins.
    const top = t.maxSpeed * this.condition;
    if (forward > top) forward = Math.max(top, forward - (4 + (forward - top) * 1.2) * h);
    if (forward > top && pullForward <= 0.2) forward = top;
    forward = clamp(forward, -t.maxReverseSpeed - 8, top * 1.25);
    if (forward < -t.maxReverseSpeed) forward = Math.min(-t.maxReverseSpeed, forward + 14 * h);
    if (Math.abs(left) < 0.004) left = 0;

    this.slip = pace > 1.2 ? clamp(Math.atan2(left, Math.abs(forward) + 0.5), -1.2, 1.2) : 0;
    const sliding = this.airborne ? 0 : clamp((Math.abs(left) - 1.1) / 3.6, 0, 1);
    this.slide += (sliding - this.slide) * (1 - Math.exp(-h * 12));
    this.spinning += (spinning - this.spinning) * (1 - Math.exp(-h * 9));
    this.surge = (forward - before) / h;

    sin = Math.sin(state.yaw);
    cos = Math.cos(state.yaw);
    state.speed = forward;
    state.velocity.set(-sin * forward - cos * left, 0, -cos * forward + sin * left);
    state.position.addScaledVector(state.velocity, h);
  }

  /** Take a knock: the new velocity is already set, this updates what follows. */
  jolt(state: VehicleState, strength: number) {
    state.speed = -state.velocity.x * Math.sin(state.yaw) - state.velocity.z * Math.cos(state.yaw);
    this.stun = Math.max(this.stun, clamp((strength - 3) / 11, 0, 1));
  }
}
