// The six timed intersections on the Crown Park–Meridian avenue.
// Coordinates are shared by road paint, signal fixtures, people and traffic.
export const civicSignals = [-315, -420, -525, -630, -735, -840];
export const crossingOffset = 13;
export const curbX = 11.25;
export const stopBar = 16.5;
export const crossingTime = 7.6;

export function signalPhase(x: number, z: number, seconds: number) {
  return (seconds + Math.abs(Math.round(x / 100) + Math.round(z / 100)) * 3) % 18;
}

export function walkSignal(z: number, seconds: number) {
  // Leave clearance at both ends of the opposing nine-second phase.
  const phase = signalPhase(0, z, seconds);
  return phase >= 9.35 && phase <= 18 - crossingTime - .3;
}
