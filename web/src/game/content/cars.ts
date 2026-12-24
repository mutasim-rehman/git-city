export type CarVariant = "cm1" | "cm3" | "cm4" | "cm5" | "cm6" | "cm7";


export const DEFAULT_CAR_VARIANT: CarVariant = "cm1";

export type CarConfig = {
  label: string;
  audioPath: string;
  scale: number;
  modelYaw: number;
  modelTilt: number;
  forwardOffset: number;
  downOffset: number;
  sideOffset: number;
  speed: number;
  accel: number;
  turnRadius: number;
  eyeOffset: number;
};

export type CarModelTuning = Pick<
  CarConfig,
  | "scale"
  | "modelYaw"
  | "modelTilt"
  | "forwardOffset"
  | "downOffset"
  | "sideOffset"
  | "speed"
  | "accel"
  | "turnRadius"
  | "eyeOffset"
>;

const DEFAULT_TUNING: CarModelTuning = {
  scale: 1,
  modelYaw: 0,
  modelTilt: 0,
  forwardOffset: 10,
  downOffset: 1.5,
  sideOffset: 0,
  speed: 60,
  accel: 65,
  turnRadius: 30,
  eyeOffset: 2,
};

function carEntry(label: string, tuning: Partial<CarModelTuning> = {}): CarConfig {
  const t = { ...DEFAULT_TUNING, ...tuning };
  return {
    label,
    audioPath: "/audios/city_music.mp3",
    ...t,
  };
}

/** Showroom / garage preview. */
export const CAR_SHOWROOM_CONFIGS: Record<CarVariant, CarConfig> = {
  cm1: carEntry("Comet GT"),
  cm3: carEntry("Arrow RS"),
  cm4: carEntry("Crosstown Taxi"),
  cm5: carEntry("Pip Hatch"),
  cm6: carEntry("Summit 4x4"),
  cm7: carEntry("Regent 58"),
};

/** In-game driving. */
export const CAR_GAME_CONFIGS: Record<CarVariant, CarConfig> = {
  cm1: {
    label: "Comet GT",
    audioPath: "/audios/city_music.mp3",
    scale: 249.95,
    modelYaw: 3.12,
    modelTilt: 0,
    forwardOffset: 10,
    downOffset: 1.5,
    sideOffset: 0,
    speed: 43,
    accel: 26,
    turnRadius: 17,
    eyeOffset: 0.8,
  },
  cm3: {
    label: "Arrow RS",
    audioPath: "/audios/city_music.mp3",
    scale: 0.17,
    modelYaw: 6.28,
    modelTilt: 0,
    forwardOffset: 10,
    downOffset: 1.5,
    sideOffset: 0,
    speed: 66,
    accel: 66,
    turnRadius: 25.5,
    eyeOffset: 2,
  },
  cm4: {
    label: "Crosstown Taxi",
    audioPath: "/audios/city_music.mp3",
    scale: 4.7,
    modelYaw: 0.0468,
    modelTilt: 0,
    forwardOffset: 10,
    downOffset: 1.5,
    sideOffset: 0,
    speed: 50,
    accel: 39,
    turnRadius: 24,
    eyeOffset: 2,
  },
  cm5: {
    label: "Pip Hatch",
    audioPath: "/audios/city_music.mp3",
    scale: 0.02,
    modelYaw: 3.1168,
    modelTilt: 0,
    forwardOffset: 10,
    downOffset: 1.6,
    sideOffset: 0,
    speed: 54,
    accel: 59,
    turnRadius: 20,
    eyeOffset: 2,
  },
  cm6: {
    label: "Summit 4x4",
    audioPath: "/audios/city_music.mp3",
    scale: 1.7,
    modelYaw: 6.28,
    modelTilt: 0,
    forwardOffset: 10,
    downOffset: 1.5,
    sideOffset: 0,
    speed: 57,
    accel: 49,
    turnRadius: 19.5,
    eyeOffset: 2,
  },
  cm7: {
    label: "Regent 58",
    audioPath: "/audios/city_music.mp3",
    scale: 0.95,
    modelYaw: 0,
    modelTilt: 0,
    forwardOffset: 10,
    downOffset: 1.5,
    sideOffset: 0,
    speed: 60,
    accel: 34,
    turnRadius: 19,
    eyeOffset: 2,
  },
};

export const CAR_CONFIGS = CAR_SHOWROOM_CONFIGS;

export const CAR_VARIANTS: CarVariant[] = Object.keys(CAR_SHOWROOM_CONFIGS) as CarVariant[];

export function getGameCarConfig(variant: CarVariant): CarConfig {
  return CAR_GAME_CONFIGS[variant] ?? CAR_GAME_CONFIGS[DEFAULT_CAR_VARIANT];
}

export function getCarConfig(variant: CarVariant, override?: Partial<CarModelTuning>): CarConfig {
  const base = CAR_SHOWROOM_CONFIGS[variant] ?? CAR_SHOWROOM_CONFIGS[DEFAULT_CAR_VARIANT];
  if (!override) return base;
  return { ...base, ...override };
}

export function getCarModelTuning(variant: CarVariant, override?: Partial<CarModelTuning>): CarModelTuning {
  const cfg = getCarConfig(variant, override);
  return {
    scale: cfg.scale,
    modelYaw: cfg.modelYaw,
    modelTilt: cfg.modelTilt,
    forwardOffset: cfg.forwardOffset,
    downOffset: cfg.downOffset,
    sideOffset: cfg.sideOffset,
    speed: cfg.speed,
    accel: cfg.accel,
    turnRadius: cfg.turnRadius,
    eyeOffset: cfg.eyeOffset,
  };
}

/** Turns world speed into the figure on the dial. Cars here are about twice life size. */
export const DIAL = 6;
export type DriveLayout = "Front" | "Rear" | "All four";
export type StreetSpec = {
  mass: number;
  maxSpeed: number;
  accel: number;
  brakeDecel: number;
  rollDecel: number;
  reverseAccel: number;
  maxReverseSpeed: number;
  maxSteerAngle: number;
  steerRate: number;
  grip: number;
  driven: number;
  looseness: number;
  agility: number;
  offroad: number;
  /** Damage taken from a hit. 1 is average, lower shrugs it off. */
  frailty: number;
  /** Body lean. 1 is average, higher wallows. */
  lean: number;
  /** Spring rate. Higher is firmer. */
  spring: number;
  layout: DriveLayout;
  character: string;
};

/**
 * One hand-tuned character per car. Every number is felt from the driver's seat:
 * nothing here is shared between two cars.
 */
const STREET: Record<CarVariant, StreetSpec> = {
  cm1: {
    mass: 1280, maxSpeed: 31, accel: 11.4, brakeDecel: 19, rollDecel: 2.3, reverseAccel: 5.4, maxReverseSpeed: 9,
    maxSteerAngle: 0.94, steerRate: 11, grip: 19.5, driven: 0.66, looseness: 0.82, agility: 9, offroad: 0.22,
    frailty: 1, lean: 0.9, spring: 105, layout: "Rear", character: "Balanced coupe. Holds a drift on the throttle.",
  },
  cm3: {
    mass: 1490, maxSpeed: 39, accel: 16.2, brakeDecel: 25, rollDecel: 1.9, reverseAccel: 6, maxReverseSpeed: 9,
    maxSteerAngle: 0.78, steerRate: 14, grip: 25, driven: 0.94, looseness: 0.52, agility: 11.5, offroad: 0.02,
    frailty: 1.25, lean: 0.45, spring: 165, layout: "All four", character: "Fastest thing in town. Hopeless on grass.",
  },
  cm4: {
    mass: 1650, maxSpeed: 27, accel: 8.6, brakeDecel: 16.5, rollDecel: 2.5, reverseAccel: 5, maxReverseSpeed: 8,
    maxSteerAngle: 0.8, steerRate: 8.5, grip: 16.8, driven: 0.6, looseness: 0.3, agility: 7.2, offroad: 0.3,
    frailty: 0.72, lean: 1.3, spring: 82, layout: "Front", character: "Steady and forgiving. Built to be bumped.",
  },
  cm5: {
    mass: 980, maxSpeed: 26, accel: 11.2, brakeDecel: 20, rollDecel: 2.9, reverseAccel: 6, maxReverseSpeed: 9,
    maxSteerAngle: 1.08, steerRate: 15, grip: 20.5, driven: 0.6, looseness: 0.14, agility: 12.5, offroad: 0.26,
    frailty: 1.4, lean: 1.05, spring: 120, layout: "Front", character: "Tiny, eager and flickable. Do not hit things.",
  },
  cm6: {
    mass: 2020, maxSpeed: 28, accel: 9.2, brakeDecel: 15, rollDecel: 3, reverseAccel: 6.5, maxReverseSpeed: 10,
    maxSteerAngle: 0.86, steerRate: 7.5, grip: 16, driven: 1, looseness: 0.4, agility: 6.2, offroad: 1,
    frailty: 0.45, lean: 1.65, spring: 62, layout: "All four", character: "Climbs hills the others slide down.",
  },
  cm7: {
    mass: 1790, maxSpeed: 32, accel: 7.4, brakeDecel: 12.5, rollDecel: 1.6, reverseAccel: 4.4, maxReverseSpeed: 7,
    maxSteerAngle: 0.7, steerRate: 6, grip: 14.2, driven: 0.6, looseness: 0.96, agility: 5.2, offroad: 0.12,
    frailty: 0.6, lean: 2.05, spring: 46, layout: "Rear", character: "A floating sofa. Long slides, longer stops.",
  },
};

export function streetTuning(id: CarVariant): StreetSpec {
  return STREET[id] ?? STREET[DEFAULT_CAR_VARIANT];
}

export function vehicleTuningFromModel(tuning: CarModelTuning): {
  maxSpeed: number;
  accel: number;
  maxSteerAngle: number;
} {
  const turnRadius = Math.max(5, tuning.turnRadius);
  return {
    maxSpeed: Math.max(40, tuning.speed),
    accel: tuning.accel,
    maxSteerAngle: Math.min(1.2, Math.max(0.15, 16.5 / turnRadius)),
  };
}

function formatRadians(rad: number): string {
  const tau = Math.PI * 2;
  const normalized = ((rad % tau) + tau) % tau;
  const candidates: [number, string][] = [
    [0, "0"],
    [Math.PI / 2, "Math.PI / 2"],
    [Math.PI, "Math.PI"],
    [(3 * Math.PI) / 2, "(3 * Math.PI) / 2"],
    [Math.PI * 2, "Math.PI * 2"],
  ];
  for (const [value, expr] of candidates) {
    if (Math.abs(normalized - value) < 0.0001) return expr;
  }
  return normalized.toFixed(4);
}

export function formatCarConfigSnippet(variant: CarVariant, tuning: CarModelTuning): string {
  const cfg = CAR_GAME_CONFIGS[variant];
  return [
    `  ${variant}: {`,
    `    label: "${cfg.label}",`,
    `    audioPath: "${cfg.audioPath}",`,
    `    scale: ${tuning.scale.toFixed(2)},`,
    `    modelYaw: ${formatRadians(tuning.modelYaw)},`,
    `    modelTilt: ${formatRadians(tuning.modelTilt)},`,
    `    forwardOffset: ${tuning.forwardOffset.toFixed(1)},`,
    `    downOffset: ${tuning.downOffset.toFixed(1)},`,
    `    sideOffset: ${tuning.sideOffset.toFixed(1)},`,
    `    speed: ${Math.round(tuning.speed)},`,
    `    accel: ${Math.round(tuning.accel)},`,
    `    turnRadius: ${tuning.turnRadius.toFixed(1)},`,
    `    eyeOffset: ${tuning.eyeOffset.toFixed(1)},`,
    `  },`,
  ].join("\n");
}

export type CarStats = {
  speed: number;
  accel: number;
  handling: number;
  braking: number;
  offroad: number;
  strength: number;
};
export const CAR_STAT_LABELS: [keyof CarStats, string][] = [
  ["speed", "Top speed"],
  ["accel", "Acceleration"],
  ["handling", "Handling"],
  ["braking", "Braking"],
  ["offroad", "Off-road"],
  ["strength", "Toughness"],
];

function statFromRange(value: number, min: number, max: number): number {
  if (max <= min) return 50;
  const t = (value - min) / (max - min);
  return Math.max(10, Math.min(100, Math.round(t * 90 + 10)));
}

/** Bars shown in every garage. They read the same numbers the physics uses. */
export function getCarStats(v: CarVariant): CarStats {
  const measures: Record<keyof CarStats, (s: StreetSpec) => number> = {
    speed: (s) => s.maxSpeed,
    accel: (s) => s.accel,
    handling: (s) => s.grip + s.agility * 0.8,
    braking: (s) => s.brakeDecel,
    offroad: (s) => s.offroad,
    strength: (s) => (s.mass / 1500) / s.frailty,
  };
  const out = {} as CarStats;
  for (const key of Object.keys(measures) as (keyof CarStats)[]) {
    const all = CAR_VARIANTS.map((id) => measures[key](streetTuning(id)));
    out[key] = statFromRange(measures[key](streetTuning(v)), Math.min(...all), Math.max(...all));
  }
  return out;
}
