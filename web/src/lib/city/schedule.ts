/**
 * Continuous daily city activity schedule and weather modulation curves.
 * All transitions use smooth Hermite pulses so traffic, crowds, business lights,
 * construction, and soundscapes evolve organically across the 24-hour cycle.
 */

export interface CityActivityState {
  hour: number;
  rain: number;
  snow: number;
  /** Morning (7-9.5) + Evening (16.5-19.5) commuter surge */
  commute: number;
  /** Daytime commercial shops & Markaz hubs (9-21) */
  commercial: number;
  /** Restaurants, chai dhabas & food streets (12-14.5, 18.5-23.5) */
  dining: number;
  /** Cinemas, night markets, illuminated entertainment (19-02) */
  nightlife: number;
  /** Daytime construction & industrial activity (7.5-17.5) */
  construction: number;
  /** Parks, viewpoints & waterfront leisure (modulated by pleasant weather) */
  parkLife: number;
  /** 24h emergency & hospital baseline */
  emergency: number;
  /** Combined pedestrian density multiplier (0.2 - 1.15) */
  pedestrianDensity: number;
  /** Combined traffic density multiplier (0.25 - 1.15) */
  trafficDensity: number;
  /** Fraction of outdoor pedestrians carrying umbrellas */
  umbrellaChance: number;
  /** Fraction of outdoor cafe/dhaba seating occupied (drops sharply in heavy rain) */
  outdoorSeatingFactor: number;
  /** Cruise speed scale factor for NPC traffic in wet/snowy conditions */
  trafficSpeedScale: number;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Smooth bell pulse peaking around [start..end] with soft ramp edges */
function windowPulse(hour: number, open: number, close: number, ramp = 1.1): number {
  const h = ((hour % 24) + 24) % 24;
  if (open < close) {
    return smooth(open - ramp, open + ramp * 0.4, h) * (1 - smooth(close - ramp * 0.4, close + ramp, h));
  }
  // Wraps past midnight (e.g. 18:00 -> 02:00)
  const late = smooth(open - ramp, open + ramp * 0.4, h);
  const early = 1 - smooth(close - ramp * 0.4, close + ramp, h);
  return h >= open - ramp ? late : h <= close + ramp ? early : 0;
}

export function isBusinessOpenFactor(hour: number, openHour: number, closeHour: number): number {
  if (openHour === 0 && closeHour === 24) return 1;
  return windowPulse(hour, openHour, closeHour, 0.85);
}

export function citySchedule(hour: number, rain = 0, snow = 0): CityActivityState {
  const h = ((hour % 24) + 24) % 24;
  const badWeather = clamp(rain * 0.95 + snow * 0.8);

  const morningRush = windowPulse(h, 7.2, 9.8, 1.0);
  const eveningRush = windowPulse(h, 16.5, 19.8, 1.1);
  const commute = clamp(morningRush * 0.95 + eveningRush);

  const commercial = windowPulse(h, 9.0, 21.5, 1.2) * (1 - badWeather * 0.22);
  const lunch = windowPulse(h, 12.0, 14.8, 0.9) * 0.72;
  const dinner = windowPulse(h, 18.2, 23.8, 1.2);
  const dining = clamp(lunch + dinner) * (1 - badWeather * 0.35);

  const nightlife = windowPulse(h, 18.8, 2.2, 1.3) * (1 - badWeather * 0.28);
  const construction = windowPulse(h, 7.5, 17.5, 0.9) * (1 - badWeather * 0.65);
  const parkLife = windowPulse(h, 6.8, 20.5, 1.4) * (1 - badWeather * 0.82);
  const emergency = 0.55 + 0.25 * commute + 0.2 * nightlife;

  const lateNightQuiet = windowPulse(h, 1.5, 5.4, 1.2);
  const pedestrianDensity = clamp(
    0.22 + 0.48 * commercial + 0.32 * dining + 0.26 * nightlife + 0.22 * parkLife - 0.18 * lateNightQuiet - 0.22 * badWeather,
    0.16,
    1.15,
  );
  const trafficDensity = clamp(
    0.28 + 0.56 * commute + 0.32 * commercial + 0.24 * nightlife - 0.18 * lateNightQuiet,
    0.22,
    1.15,
  );

  return {
    hour: h,
    rain,
    snow,
    commute,
    commercial,
    dining,
    nightlife,
    construction,
    parkLife,
    emergency,
    pedestrianDensity,
    trafficDensity,
    umbrellaChance: clamp((rain - 0.08) * 1.45),
    outdoorSeatingFactor: clamp(1 - rain * 0.88 - snow * 0.92, 0.08, 1),
    trafficSpeedScale: clamp(1 - rain * 0.24 - snow * 0.3, 0.64, 1),
  };
}
