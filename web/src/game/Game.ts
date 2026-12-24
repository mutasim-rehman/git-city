import * as THREE from "three";
import { InputManager } from "./input/InputManager";
import { VehicleController } from "./physics/VehicleController";
import type { GameState, VehicleTuning } from "./state";
import { createDefaultVehicleState, DEFAULT_VEHICLE_TUNING } from "./state";

export type GameConfig = {
  initialPosition: THREE.Vector3;
  initialYaw: number;
  vehicleTuning?: Partial<VehicleTuning>;
};

const turnBetween = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Game {
  readonly input: InputManager;
  readonly vehicle: VehicleController;
  readonly state: GameState;
  /**
   * Where to draw the car. Physics moves in fixed steps that never line up with
   * the screen's own refresh, so drawing the raw physics position stutters. This
   * pose sits between the last two steps and moves evenly from frame to frame.
   */
  readonly shown = { position: new THREE.Vector3(), yaw: 0 };
  /** How far the current frame is between the last two physics steps, 0 to 1. */
  blend = 0;

  private accumulator = 0;
  private readonly fixedDt = 1 / 60;
  private readonly from = { position: new THREE.Vector3(), yaw: 0 };
  private pace = 1 / 60;
  private owed = 0;

  constructor(cfg: GameConfig) {
    this.input = new InputManager();
    this.vehicle = new VehicleController({ ...DEFAULT_VEHICLE_TUNING, ...(cfg.vehicleTuning ?? {}) });
    this.state = {
      player: {
        vehicle: createDefaultVehicleState(cfg.initialPosition, cfg.initialYaw),
      },
    };
    this.settle();
  }

  setVehicleTuning(partial: Partial<VehicleTuning>) {
    Object.assign(this.vehicle.tuning, partial);
  }

  /** Forget the previous pose, after a teleport. */
  settle() {
    const car = this.state.player.vehicle;
    this.from.position.copy(car.position);
    this.from.yaw = car.yaw;
    this.shown.position.copy(car.position);
    this.shown.yaw = car.yaw;
  }

  /**
   * Browser frame times jump about by a few milliseconds even when the picture is
   * smooth. Follow their average, and pay back any difference slowly.
   */
  private even(delta: number) {
    if (delta > 0.09) {
      this.pace = Math.min(delta, 0.1);
      this.owed = 0;
      return this.pace;
    }
    this.pace += (delta - this.pace) * 0.12;
    this.owed += delta - this.pace;
    const repay = this.owed * 0.12;
    this.owed -= repay;
    return Math.max(0, this.pace + repay);
  }

  /**
   * Advance the simulation using a fixed time step for stability.
   * Call this from render-loop with the variable `delta` provided by R3F.
   */
  update(deltaSeconds: number, onFixedStep?: (fixedDt: number) => void, parked = false) {
    const dt = this.even(Math.max(0, Math.min(deltaSeconds, 0.1)));
    this.accumulator += dt;

    // Cap to avoid spiral-of-death after tab becomes inactive
    const maxSteps = 8;
    let steps = 0;

    const snapshot = this.input.consumeSnapshot();
    const car = this.state.player.vehicle;
    if (parked) {
      car.speed = 0;
      car.velocity.set(0, 0, 0);
    }
    const control = {
      throttle: snapshot.throttle,
      brake: snapshot.brake,
      steer: snapshot.steer,
      handbrake: snapshot.handbrake,
    };

    while (this.accumulator >= this.fixedDt && steps < maxSteps) {
      this.from.position.copy(car.position);
      this.from.yaw = car.yaw;
      if (!parked) this.vehicle.step(car, control, this.fixedDt);
      onFixedStep?.(this.fixedDt);
      this.accumulator -= this.fixedDt;
      steps++;
    }
    if (steps === maxSteps) this.accumulator = Math.min(this.accumulator, this.fixedDt);

    if (this.from.position.distanceToSquared(car.position) > 36) this.settle();
    this.blend = Math.max(0, Math.min(1, this.accumulator / this.fixedDt));
    this.shown.position.lerpVectors(this.from.position, car.position, this.blend);
    this.shown.yaw = this.from.yaw + turnBetween(this.from.yaw, car.yaw) * this.blend;
    return snapshot;
  }
}
