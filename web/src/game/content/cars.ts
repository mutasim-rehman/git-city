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

export function streetTuning(id:CarVariant) {
  const cfg = getGameCarConfig(id);
  const mass = { cm1:1280, cm3:1490, cm4:1650, cm5:980, cm6:2020, cm7:1790 }[id];
  const [wheelbase,centerHeight,trailGrip,spring,grip,brakeDecel] = {
    cm1:[5.92,1.06,1,14,.81,15], cm3:[5.5,.84,.91,17,.96,17],
    cm4:[6.05,1.17,1.05,12,.75,14], cm5:[4.62,1.08,1,13,.82,14.6],
    cm6:[6.09,1.46,1.42,10,.76,14], cm7:[6.23,1.24,.92,9,.69,12.5],
  }[id];
  return {...vehicleTuningFromModel(cfg), mass, wheelbase,centerHeight,trailGrip,spring,grip,
    accel:(6+cfg.accel*.1)*Math.sqrt(1350/mass),
    maxSpeed:12+cfg.speed*.16, brakeDecel, rollDecel:2.4, reverseAccel:5, maxReverseSpeed:8};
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
  handling: number;
  accel: number;
};

function statFromRange(value: number, min: number, max: number): number {
  if (max <= min) return 50;
  const t = (value - min) / (max - min);
  return Math.max(10, Math.min(100, Math.round(t * 90 + 10)));
}

export function getCarStats(v: CarVariant): CarStats {
  const configs = CAR_VARIANTS.map((id) => CAR_GAME_CONFIGS[id]);
  const speeds = configs.map((c) => c.speed);
  const accels = CAR_VARIANTS.map((id) => streetTuning(id).accel);
  const turns = configs.map((c) => c.turnRadius);

  const speedMin = Math.min(...speeds);
  const speedMax = Math.max(...speeds);
  const accelMin = Math.min(...accels);
  const accelMax = Math.max(...accels);
  const turnMin = Math.min(...turns);
  const turnMax = Math.max(...turns);

  const cfg = CAR_GAME_CONFIGS[v];
  return {
    speed: statFromRange(cfg.speed, speedMin, speedMax),
    accel: statFromRange(streetTuning(v).accel, accelMin, accelMax),
    handling: statFromRange(turnMax - cfg.turnRadius + turnMin, turnMin, turnMax),
  };
}
